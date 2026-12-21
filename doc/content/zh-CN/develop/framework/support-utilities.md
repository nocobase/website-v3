---
title: 缓存、文件存储驱动、日志与 ID 生成
metaDescription: 了解 @nocobase/caching、@nocobase/drive、@nocobase/logging 与 @nocobase/snowflake 的宿主服务接入、配置选项及运行边界。
---

NocoBase 3 通过宿主服务 Token 提供四类服务端支撑能力：`@nocobase/caching`（`cachingToken`）、`@nocobase/drive`（`driveManagerToken`）、`@nocobase/logging`（`loggingToken`）和 `@nocobase/snowflake`（`idGeneratorToken`）。应用和插件应复用这些宿主实例，而不是在每次请求中创建独立实例。

## 缓存

`@nocobase/caching` 提供带命名空间的缓存、计数器和布隆过滤器。应用使用 `@nocobase/app-server/caching` 的 `cachingToken` 复用宿主实例；缓存用于加速读取，不能成为业务数据唯一来源。

### 在应用与插件中接入

缓存 Provider 根据应用配置创建共享服务。应用或插件的服务端 Provider 可以通过 `app.container` 调用以下函数，再把返回的缓存传给业务服务：

```ts
import { cachingToken } from '@nocobase/app-server/caching';
import type { ServiceResolver } from '@nocobase/service-provider';

export function orderSummaryCache(container: ServiceResolver) {
  return container.resolve(cachingToken).getCache({
    namespace: '@example/orders:summary',
    defaultTtl: '30s',
  });
}
```

业务中使用 `cache.wrap(key, loader)` 读取，提交数据变更后使相应键失效。应用和插件都不应自行销毁宿主的 Caching；独立实例才由创建方负责释放。

### 缓存读取、命名空间与其他能力

下面使用库的默认内存驱动演示独立生命周期：

```ts
import { createCaching } from '@nocobase/caching';

const caching = createCaching();
const cache = caching.getCache({ namespace: 'orders:summary', defaultTtl: '30s' });
try {
  const summary = await cache.wrap('today', async () => ({ count: 3 }));
  console.log(summary.count);
  await cache.delete('today');
} finally {
  await caching.dispose();
}
```

应用中的插件应从宿主取得 Caching，不要每个请求创建和销毁实例。`get()` 未命中返回 `undefined`；`set()` 写入，`delete()` 失效，`take()` 读取并删除。`wrap()` 在未命中时运行 loader，并合并当前进程内同一键的并发加载。TTL 的数字单位为毫秒，配置也可使用 `30s` 等时长字符串。根据写入路径主动删除或更新缓存，不要只依赖过期时间保证重要业务读取的正确性。

命名空间分隔模块的键，但不会自动分隔租户、用户或权限范围。缓存包含权限过滤后的结果时，键必须覆盖这些维度，或只缓存无权限差异的公共数据。权限变化后同步失效相关缓存。

同一 Provider 的初始化参数首次使用后固定；冲突配置会报错。内置 `memory` 驱动只在当前进程有效，多实例不会共享缓存。自定义驱动通过 `registerCachingDriver()` 注册，不能仅把配置改成 `redis` 就获得未安装的驱动。

`getCounter()` 提供计数和原子递增，首次创建时应用 TTL；`getBloomFilter()` 提供集合概率查询。布隆过滤器可能误判“存在”，命中后仍需查权威存储确认。

`wrap()` 的合并不是分布式锁，不能用它保障支付、库存等操作只执行一次。业务唯一约束与事务仍放在数据库。宿主关闭时释放 Provider，独立实例由调用方 `dispose()`。

## 文件存储与驱动

`@nocobase/drive` 统一文件存储驱动，宿主通过 `@nocobase/app-server/drive` 的 `driveManagerToken` 提供管理器。文件插件在它上面提供文件记录、上传、下载和访问控制。

### 配置磁盘

```ts
// server/config/drive.ts
import { defineAppConfig } from '@nocobase/app-server/config';
import type { AppDriveConfig } from '@nocobase/drive';

export default defineAppConfig<AppDriveConfig>(({ paths }) => ({
  default: 'local',
  disks: {
    local: {
      driver: 'fs',
      location: paths.storage('files'),
      visibility: 'private',
    },
  },
}));
```

`default` 选择默认磁盘，`disks` 声明可用磁盘。解析管理器后用 `drive.use('local')` 选择磁盘，再调用该磁盘的文件读写接口。磁盘名会被业务配置引用，重命名时需要同步引用。

| 驱动 | 主要配置 | 使用场景 |
| --- | --- | --- |
| `fs` | `location`、`visibility`、可选 `url` | 本地或挂载的共享文件系统 |
| `s3` | bucket、region、credentials、可选 endpoint | S3 及兼容服务 |
| `oss` | bucket、region、credentials | 阿里云 OSS，可使用受支持的 RAM Role 配置 |

服务端凭据通过环境与配置系统提供，不要发给浏览器。文件键应由业务层生成和校验；不要直接把用户输入当成本地绝对路径。

### 在应用与插件中读写文件

磁盘配置由应用提供，应用和插件通过同一个 Token 取得管理器。下面将业务生成的文本写入默认磁盘：

```ts
import { driveManagerToken } from '@nocobase/app-server/drive';
import type { ServiceResolver } from '@nocobase/service-provider';

export async function writeOrderExport(
  container: ServiceResolver,
  key: string,
  content: string,
): Promise<string> {
  const disk = container.resolve(driveManagerToken).use();
  await disk.put(key, content);
  return key;
}
```

调用方在服务端生成 `key`，例如 `exports/orders/<id>.csv`，并保存磁盘名和文件键供后续查找。`get(key)` 读取内容，`delete(key)` 删除文件；创建导出前仍需完成业务授权。

这个函数只写入存储对象，不创建文件插件的记录，也不生成可公开访问的 URL。需要完整的上传、文件记录与访问流程时接入文件插件。插件复用宿主磁盘配置，不在每次请求中创建新的管理器。

### 存储边界、部署与测试

`visibility: 'private'` 不会替文件系统自动配置操作系统权限，也不会自动保护一个公开的 HTTP 目录。`url` 只参与 URL 生成，不会创建下载路由。默认文件系统驱动没有内置签名下载或签名上传能力。需要私有文件访问时，使用文件插件的授权下载接口，或在自定义接口中完成身份和资源检查。对象存储的签名能力也取决于具体驱动，不应假定所有磁盘行为一致。

宿主启动时准备配置的文件系统目录；独立使用库时由调用方准备存储位置。多实例使用本地磁盘时，需要共享卷或改用对象存储。

`storage/files` 属于业务数据，应随数据库中的文件元数据一起备份。删除元数据不等于已经删除对象，反过来也一样；业务服务应安排失败重试和孤立文件清理。测试使用临时磁盘或驱动 fake，避免改写真实文件。更多应用层能力见[插件管理](../app/capabilities/plugin-management.md)。

## 日志

`@nocobase/logging` 提供结构化日志、来源标记、输出和轮换。应用通过 `@nocobase/app-server/logging` 的 `loggingToken` 取得服务。

### 结构化业务上下文与共用日志

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import type { ServiceResolver } from '@nocobase/service-provider';

export function orderLogger(container: ServiceResolver) {
  return container.resolve(loggingToken).getLogger('@example/orders');
}
```

调用返回的 logger，例如 `logger.info({ orderId }, 'Order submitted')`，失败时使用 `logger.error({ err: error, orderId }, 'Order submission failed')`。把可检索字段放在对象中，不要全部拼进消息字符串。

`getLogger(source)` 的 source 记录为 `logger` 字段，不会自动创建独立文件。无参数时通常使用 `system` 来源；默认文件名仍是 `app`。

在应用或插件的 Provider 中把 `app.container` 传给 `orderLogger()`，再将 logger 注入业务服务。来源名使用稳定的包名或模块名，便于按 `logger` 字段过滤；输出位置、等级和轮换由应用配置统一管理。插件不重新配置或关闭共享日志服务。

请求、任务与定时执行的上下文可能不同。需要关联时显式传递业务 ID 和关联 ID，不能假定 HTTP 上下文自动出现在后台任务中。测试时可以给业务服务传入记录调用的 logger 替身，验证关键字段和错误分支；文件轮换属于输出集成测试。

### 输出配置、轮换与数据处理

```yaml
logging:
  level: info
  file:
    enabled: true
    name: app
    retentionDays: 7
    maxFileSizeMB: 10
    maxTotalSizeMB: 500
  console:
    enabled: true
    pretty: false
  loggers:
    request:
      file:
        name: request
```

文件输出始终是 JSON Lines，`console.pretty` 只影响终端。应用日志放在持久化的 `storage/logs/`，不会因来源名不同而改变目录。示例将 request 日志送到自己的文件，其余共享 app 文件。

文件按 UTC 日期和单段大小轮换；保留天数和总大小预算覆盖目录里的日志文件。一个日志目录应由一个进程管理，多进程不会协调轮换状态。使用 App Host 时，宿主的输出策略与身份绑定优先。

优先保留请求关联 ID、业务记录 ID、模块来源和错误对象，便于从请求追踪到任务。需要启动细节或请求开始信息时临时使用 debug，排查后恢复适合环境的级别。

不要主动写入密码、Cookie、Token、完整个人资料或大文件内容。内置脱敏不能替代正确选择日志字段。日志文件需要自己的保留策略；普通诊断日志也不能替代不可丢失的业务审计记录。宿主在关闭时等待日志清理；独立库使用者自行安排生命周期。部署时保留日志目录并监测磁盘占用。

## ID 生成

`@nocobase/snowflake` 生成带时间顺序的 JavaScript 安全整数 ID。应用通过 `@nocobase/app-server/id-generator` 的 `idGeneratorToken` 共享生成器。

### 宿主生成器与配置

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import type { ServiceResolver } from '@nocobase/service-provider';

export function nextOrderId(container: ServiceResolver): string {
  return container.resolve(idGeneratorToken).generateString();
}
```

`generate()` 返回安全整数，`generateString()` 返回其字符串形式。接口与数据库字段保持一致即可；不要把任何长度的第三方整数 ID 都强制转成 JavaScript number。

需要独立运行时可创建 `new SnowflakeIdGenerator({ workerId })`。一个进程内复用同一生成器，不要在每次调用时创建新实例，否则同秒内序列会重新开始。

应用与插件共用宿主生成器，通过业务服务或 Provider 传入 `app.container`。Worker 配置由部署应用统一提供，不能让每个插件自行使用相同 worker 创建生成器。浏览器需要新记录 ID 时，通过业务接口让服务端生成。

```yaml
snowflake:
  workerId: 1
```

这是当前实例的配置示例，多实例应分配不同值。业务测试可以注入固定序列的生成器替身；验证算法时则使用独立生成器，检查同秒序列、时钟回退和边界值。

### Worker、时钟与业务边界

本实现使用秒级时间、5 位 worker 和 16 位序列。`workerId` 范围为 0–31，通过 `snowflake.workerId` 或 `SNOWFLAKE_WORKER_ID` 设置。同一 ID 空间里并发运行的生成器必须使用不同 worker ID，配置不会自动协调分配。

同一秒序列用尽、时钟回退到上一个生成时间之前，或数值超出安全整数范围时会抛错，不会静默返回重复 ID。服务部署需要稳定时钟与 worker 分配；快速重启同一 worker 也要考虑同秒序列复用风险。数据库唯一约束仍然必要。

时间有序不等于严格的全局提交顺序，不同 worker 的 ID 不能证明事务先后。ID 包含时间和 worker 信息，也不是不可猜测的认证凭据。不要把 Snowflake 用作密码重置链接、会话密钥或 API Token。数据库自动主键、业务编号与对外随机标识可以各自选择合适机制；记录 ID 生成也不会替代访问控制。

## 接口与实现

- [Caching service](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/caching.ts)
- [Cache contracts](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/types.ts)
- [Caching driver registration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/caching/src/drivers.ts)
- [Host caching service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/caching/token.ts)
- [Disk configuration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/drive/src/types.ts)
- [Filesystem integration](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/drive/skills/nocobase-drive/references/fs.md)
- [Host drive provider](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/drive/provider.ts)
- [Host drive service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/drive/token.ts)
- [Logging configuration and guarantees](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/logging/README.md)
- [Host logging service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/logging/token.ts)
- [Snowflake implementation](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/snowflake/src/snowflake.ts)
- [Host ID service](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/id-generator/provider.ts)
