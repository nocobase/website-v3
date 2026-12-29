---
title: Message queues
deprecated: true
---

`@nocobase/message-broker` publishes and receives messages within an application, between applications, and between an application and external systems. Business code uses only the logical names of publishers and subscriptions; the application's configuration decides which middleware carries the messages and which exchanges and queues they map to. The Default template already registers the host message broker service and `@nocobase/app-plugin-message-broker`, which provides the outbox and the inbox.

## Choose background jobs, task queues or message queues

All three run code outside the request and retry after failures. They differ in who consumes the work and what they guarantee:

| Need | [Background jobs](jobs.md) `@nocobase/jobs` | [Task queues](task-queues.md) `@nocobase/queue` | Message queues `@nocobase/message-broker` |
| --- | --- | --- | --- |
| Main purpose | Run background work | Queue this application's work and control how it runs | Deliver messages to independent subscriptions, consistently with the business transaction |
| Send only after the business transaction commits | No | No | `publish(message, { transaction })` writes the outbox in the same transaction |
| Several consumers of one message | No; one submission runs one Job class | Every handler on the queue processes the same job; the job completes only when all succeed, and a retry runs all of them again | Each subscription acknowledges, retries and dead-letters on its own |
| Deduplication | None; each submission is a new job | A job ID that still exists adds nothing; once removed from history it can be added again | The inbox records (subscription, `messageId`) in the handler's transaction |
| Delay, priority, rate limit, cancellation | No | Yes | Delayed retries only |
| Physical names and message format | Derived | Derived; JSON in a private envelope | Configured per logical name to match resources in the middleware; byte bodies with headers |

Use message queues when an event must leave only after the business data commits, when a handler's database writes must take effect once per message, when several subscriptions must each receive every message, or when other systems produce or consume the messages. Use background jobs to run a piece of work outside the request, and task queues when you need delays, priorities, rate limits or cancellation. Whether an external system is involved does not decide the choice.

When a subscription handler submits a background job or a task queue job, the submission and the inbox transaction are not atomic: submitting inside the transaction may submit again on a retry, and submitting after the commit may lose the hand-over in a crash. A task queue job can be deduplicated with a fixed job ID derived from the message. `addJob()` takes no ID, so a background job deduplicates on the result it writes, for example with a unique constraint on that data.

## Publish and subscribe to messages

The examples below use orders: creating an order publishes an "order placed" event, and a shipments subscription creates a shipment when it receives the event.

### Get the service and register subscriptions

Resolve the application's shared service from `messageBrokerServiceToken` in `@nocobase/app-server/message-broker`. Do not create a token of your own with the same name: it is a different key and does not resolve the host service.

Register subscriptions in a provider's `boot()`. The host's `MessageBrokerServiceProvider` sets up the service in its `start()`, after every provider has completed `boot()`, and checks each subscription's options against its backend's capabilities then:

```ts
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { DatabaseConnection } from '@nocobase/db';
import type { StandardSchema, UnregisterHandler } from '@nocobase/message-broker';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

export interface OrderPlaced {
  readonly orderId: string;
  readonly customer: string;
}

export const orderPlacedSchema: StandardSchema<OrderPlaced> = z.object({
  orderId: z.string().min(1),
  customer: z.string().min(1),
});

export class OrderShipmentsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@example/order-shipments';
  private unregister?: UnregisterHandler;

  public override boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription<OrderPlaced>('orderShipments', {
        schema: orderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const transaction = context.transaction as DatabaseConnection;
        await transaction.repository('shipments').createOne({
          values: { orderId: message.body.orderId, customer: message.body.customer },
        });
      });
    return Promise.resolve();
  }

  public override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

Each subscription takes one handler. A subscription registered after the service is set up starts consuming at once. `consume()` returns an unregister function; once it resolves, every call already started has finished. Call and await it in `shutdown()` before releasing the resources the handler depends on.

### Publish messages in a business transaction

Pass the business transaction to `publish()`. The message is written to the outbox in the same transaction as the business data and sent after the commit; when the transaction rolls back, the message is never sent:

```ts
import type { DatabaseConnection } from '@nocobase/db';
import type { MessageBrokerService } from '@nocobase/message-broker';
import type { OrderPlaced } from './order-shipments-provider.js';

export async function placeOrder(
  broker: MessageBrokerService,
  transaction: DatabaseConnection,
  order: { id: string; customer: string },
) {
  await transaction.repository('orders').createOne({ values: order });
  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: { orderId: order.id, customer: order.customer },
      messageId: `order-placed:${order.id}`,
      key: order.id,
      type: 'order.placed',
    },
    { transaction },
  );
}
```

A `publish()` with a transaction resolves once the outbox row is written, with `deferred: true` in the receipt. It needs `@nocobase/app-plugin-message-broker` and may be called before the service is set up. The outbox table lives on the default database connection, so the business transaction must use that connection too.

A `publish()` without a transaction goes straight to the backend and resolves once the backend confirms the message; it fails if no confirmation arrives within 10 seconds. It needs the service to be set up, so do not publish this way directly in `boot()`.

### Message fields and codecs

| Field | Description |
| --- | --- |
| `body` | The message body, turned into bytes by the codec |
| `messageId` | Identifies one business event and stays the same on every redelivery; defaults to a random UUID |
| `key` | The partition or ordering key; see [Message ordering](#message-ordering) |
| `type` | The message type, such as `order.placed` |
| `headers` | Message headers; values must be strings |
| `contentType` | Overrides the content type the codec sets |
| `correlationId`, `replyTo` | Carried as is; build request-reply in your own code when you need it |
| `timestamp` | Defaults to the publishing time |

`jsonCodec` is the default. Use `rawCodec` to send a `Buffer` as is, or provide any object with `contentType`, `encode()` and `decode()`. Pass a codec as `publisher(name, { codec })` or `subscription(name, { codec })`.

A subscription's `schema` accepts any [Standard Schema](https://standardschema.dev) validator, such as zod. A message that fails decoding or validation never reaches the handler and is not retried: it goes directly to final failure handling.

### Handler results and retries

A handler that returns normally acknowledges the message, and a throw requests a retry. A handler can also return the result of one of these functions from `@nocobase/message-broker`:

| Return value | Result |
| --- | --- |
| `ack()` | Acknowledges the message |
| `retry({ delay })` | Retries after `delay` milliseconds; a backend without delayed retries treats it as a final failure |
| `reject(reason)` | Stops retrying and goes to final failure handling |

```ts
import { reject, retry } from '@nocobase/message-broker';

broker.subscription<ErpOrder>('erpOrders', { schema: erpOrderSchema, inbox: true })
  .consume(async (message, { transaction }) => {
    if (message.type !== 'order.updated') return reject('unknown type');
    if (!(await erpIsReady())) return retry({ delay: 30_000 });
    await saveErpOrder(message.body, transaction);
  });
```

`ErpOrder`, `erpOrderSchema`, `erpIsReady()` and `saveErpOrder()` in the example come from your business code.

When a message reaches the subscription's `maxAttempts`, or the handler returns `reject()`, the backend applies its final failure handling, such as moving the message to a dead-letter queue. The failure reason may travel with the message to the dead letter, so keep sensitive data out of error messages and rejection reasons.

`context.attempt` starts at 1. `context.signal` aborts when the service shuts down; a throw or `retry()` after that redelivers the message immediately, even at the attempt limit, instead of sending it to the dead letter.

## Delivery semantics

### At-least-once delivery and deduplication

Delivery is at least once in both directions:

- The outbox marks a row sent only after the middleware confirms the message. If the process crashes after the confirmation and before the row is marked, the message is sent again.
- When an acknowledgement is lost on the way, the middleware redelivers the message.

Every message therefore needs a fixed `messageId` that identifies the business event and stays the same on every resend. Derive it from the event, such as `order-placed:<order ID>`, or generate a UUID once for the event, store it with the event and reuse it. When you publish through the outbox, the default UUID is stored with the row, so resends keep it; a `publish()` without a transaction that is repeated without a `messageId` gets a new ID each time. A later change to the same record is a new event and needs a new `messageId`.

Handlers must tolerate repeated messages. Either check whether the effect already happened, or set `inbox: true` on the subscription:

- The service records (subscription, `messageId`) and runs the handler in one transaction, and the handler writes to the database through `context.transaction`. A message already recorded is acknowledged and skipped without running the handler.
- When the handler throws or returns `retry()` or `reject()`, its business writes roll back together with the inbox record.
- The inbox remembers a message only for `inboxRetention` (7 days by default), and protects only data written through `context.transaction`. Calls to external APIs, emails and other external effects need their own protection against running twice.

### Message ordering

Messages with the same `key` are processed in publishing order only when both of these hold:

- The backend declares the `orderedByKey` capability.
- The subscription is configured with `ordered: true`.

Within one sending round, the outbox holds back later messages with the same `key` as a failed message so they do not overtake it; retries across rounds can still change the order. For state snapshots, carry a version in the message and let the receiver drop stale versions. Incremental events that must apply in sequence need an ordering scheme of their own, such as a per-key sequence number.

## Configure backends

### Bind logical names to backends

The `messageBroker` section of the application configuration defines backends and maps logical names to physical resources. The Default template uses the in-process `inMemory` backend in `server/config/message-broker.ts`:

```ts
defaults: () => ({
  default: 'memory',
  backends: { memory: { adapter: 'inMemory' } },
}),
```

Production usually replaces it with real middleware in the runtime configuration, for example:

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection: # credentials, port and TLS: see Multi-instance deployment
        host: rabbitmq.internal
        vhost: my-app-production
      publishers:
        orderEvents:
          exchange: orders.events
          routingKey: order.placed
      subscriptions:
        orderShipments:
          queue: orders.shipments
          maxAttempts: 5
          retryDelay: 10000
          concurrency: 4
```

Names are bound as follows:

- A logical name binds to the backend that declares it under `publishers` or `subscriptions`; an undeclared name uses the backend named by `default`.
- Only a backend that allows implicit bindings accepts undeclared names. `inMemory` does; production backends do not.
- Declaring the same name on two backends is an error.

Switching middleware changes only this section; business code stays the same. Each backend's implementation defines its connection options and physical names. For the complete RabbitMQ configuration, see [Multi-instance deployment](../../deployment/multi-instance-deployment.md#message-broker-deliver-messages-between-instances-and-external-systems-through-rabbitmq).

### Common subscription options

Besides the physical names its backend defines, every subscription binding accepts these options:

| Option | Default | Description |
| --- | --- | --- |
| `maxAttempts` | The backend's default, otherwise `3` | Maximum attempts per message, including the first |
| `retryDelay` | `0` | Milliseconds to wait before redelivering a failed message |
| `concurrency` | `1` | Messages each instance handles at the same time |
| `ordered` | `false` | Whether to keep order per `key` |

### The inMemory backend for development

`inMemory` delivers messages only within the current process and shares nothing between instances. When the process exits, every message is lost, including messages the outbox has already handed to it and marked sent. It suits development and tests, not production or multi-instance deployments.

`inMemory` organizes messages by topic:

- `publishers.<name>.topic` and `subscriptions.<name>.topic` set the topic of a binding; it defaults to the logical name.
- Every subscription of a topic receives every message published to it.
- When a `topics` list is given, every binding's topic must be in it.

For example, to let two subscriptions both receive the messages `orderEvents` publishes:

```ts
defaults: () => ({
  default: 'memory',
  backends: {
    memory: {
      adapter: 'inMemory',
      subscriptions: {
        orderShipments: { topic: 'orderEvents' },
        customerOrderStats: { topic: 'orderEvents' },
      },
    },
  },
}),
```

### Backend capabilities and resource checks

Each backend declares the capabilities it supports. When a configuration or call needs one its backend lacks, the service refuses it instead of quietly doing less:

| Capability | Needed by | Checked |
| --- | --- | --- |
| `perMessageAck` | `concurrency` above 1 | At setup |
| `delayedRetry` | `retryDelay` above 0 | At setup |
| `delayedRetry` | A handler returning `retry({ delay })` | At the call; a final failure if unsupported |
| `orderedByKey` | `ordered: true` | At setup |
| `deadLetter` | Final failure handling | At setup |

`inMemory` supports all four capabilities. A subscription with `inbox: true` needs a registered inbox, and a `publish()` with a transaction needs a registered outbox; both are checked as well.

The application never creates exchanges, queues, topics or consumer groups. Operators create them, and other systems depend on their names and settings. At setup, every backend checks that the resources its configuration references exist. A missing resource fails startup with one error that lists each missing resource and the logical name using it, for example:

```text
Message broker backend "rabbit" is missing exchange "shop.orders" (publisher "orderEvents")
```

A name first used after setup is bound and checked on its first call, including a publish with a transaction, so a message the middleware cannot route fails the caller at once instead of waiting in the outbox. A failed check runs again on the next call, so a resource an operator creates later takes effect without a restart.

`describe()` returns the default backend, each backend's adapter and capabilities and whether it is shared between instances, the logical names in use with their backends, and whether an outbox and an inbox are registered. A status page can use it to point out configuration problems.

## Outbox and inbox

`@nocobase/app-plugin-message-broker` creates the `messageBrokerOutbox` and `messageBrokerInbox` tables on the default database connection and runs the outbox relay. It provides no backend of its own and works with any backend; keep this plugin when you register a middleware backend.

### How the outbox sends messages

- A publish with a transaction adds one write to the business transaction. After the commit, the current instance sends the message at once; in addition, every instance checks every `pollInterval` for messages that a crashed or busy instance left behind.
- Each round reads up to 100 due rows and publishes them, then marks the rows the middleware confirmed as sent. Unconfirmed rows are retried after 2 seconds, doubling up to 5 minutes, with no limit on attempts: the business data has been committed, so the message is never dropped. A row's `attempts` and `lastError` show how many times it was tried and why the last attempt failed.
- An idle round runs one indexed query and takes no lock. When rows are due, the instance takes the concurrency lock `message-broker:outbox` before reading and sending them, so only one instance at a time sends a given row. Multi-instance deployments need a shared concurrency backend, such as Redis; with process-local locks, each instance sends on its own and receivers can rely only on `messageId` deduplication.
- A message body stored in the outbox is limited to 64 KB on every database. For larger data, publish a reference to it, such as a record ID or a file URL.

### Retention settings

Sent outbox rows and inbox rows are deleted periodically, at most once an hour per instance, under the same concurrency lock. Set the retention in the `messageBrokerOutbox` section, in milliseconds; every field is optional:

```yaml
messageBrokerOutbox:
  pollInterval: 5000
  outboxRetention: 86400000
  inboxRetention: 604800000
```

| Field | Default | Description |
| --- | --- | --- |
| `pollInterval` | `5000` (5 seconds) | How often each instance checks for messages to send |
| `outboxRetention` | `86400000` (1 day) | How long sent rows are kept for inspection; `0` deletes them at the next cleanup |
| `inboxRetention` | `604800000` (7 days) | How long processed messages are remembered, the window in which a redelivery is recognized |

Set `inboxRetention` longer than the time in which the middleware may redeliver a message; a duplicate that arrives after the retention period runs the handler again.

## Connect RabbitMQ or other message middleware

Production and multi-instance deployments need to replace `inMemory` with middleware shared between instances. The production backend currently available is the commercial plugin `@nocobase/app-plugin-message-broker-rabbitmq`:

- Register the RabbitMQ plugin in the application and keep `@nocobase/app-plugin-message-broker`, which continues to provide transactional publishing and inbox deduplication.
- Add a `rabbitmq` backend to `messageBroker`: publishers map to exchanges and routing keys, subscriptions to queues, and retries and dead letters to retry and dead-letter queues.
- Have a RabbitMQ administrator create the exchanges, queues, bindings and dead-letter settings in advance and grant the application's account the required permissions.
- In multi-instance deployments, also switch concurrency control to the Redis backend so that instances do not send the same outbox messages more than once.

To receive messages from an external system, map a subscription to the queue the external system publishes to; external systems can also read the messages the application publishes through the same middleware. When a message body is not JSON, give the subscription `rawCodec` or a custom codec.

For plugin registration, the RabbitMQ configuration, the resource list and account permissions, see [Multi-instance deployment](../../deployment/multi-instance-deployment.md#message-broker-deliver-messages-between-instances-and-external-systems-through-rabbitmq). Other middleware needs a new backend implementation, described in the interfaces below.

## Interfaces and implementation

- [Message broker API, semantics and backend contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/libs/message-broker/README.md)
- [Outbox, inbox and relay](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/plugins/app-plugin-message-broker/README.md)
- [Host service contract](https://github.com/nocobase/nocobase/blob/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/app/app-server/src/message-broker/token.ts)
- [Example plugin: orders, shipments and payments](https://github.com/nocobase/nocobase/tree/d42346ccce9f624726eae3c800b4b82f0059a83e/packages/examples/app-plugin-message-broker-example)
