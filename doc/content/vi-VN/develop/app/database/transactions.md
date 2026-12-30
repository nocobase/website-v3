---
title: Giao dịch
metaDescription: "Xác định ranh giới giao dịch (transaction) trong NocoBase 3, sử dụng savepoint lồng nhau và các callback afterCommit/afterRollback, xử lý xung đột 409 từ ràng buộc duy nhất và khóa lạc quan, và phân định trách nhiệm giữa giao dịch, biên nhận idempotency, khóa đồng thời và khóa migration."
---

Giao dịch (transaction) bảo đảm một nhóm thao tác trên cùng một kết nối cơ sở dữ liệu sẽ cùng commit hoặc cùng rollback. Trước tình huống chỉnh sửa đồng thời hoặc client thử lại khi quá thời gian chờ, chỉ riêng giao dịch là chưa đủ: hãy kết hợp thêm ràng buộc duy nhất của cơ sở dữ liệu, kiểm tra phiên bản khóa lạc quan và biên nhận idempotency để duy trì tính nhất quán dữ liệu.

## Sử dụng kết nối giao dịch

Đặt các thao tác đọc và ghi buộc phải cùng thành công hoặc cùng thất bại vào trong một giao dịch, đồng thời bảo đảm mọi thao tác bên trong callback đều dùng kết nối giao dịch `tx` được truyền vào:

```ts
await db.transaction(async (tx) => {
  const orders = tx.repository('orders').withPolicy(orderPolicy);
  const customers = tx.repository('customers').withPolicy(customerPolicy);

  const order = await orders.findOne({ filter: { id: orderId } });
  if (!order) throw new Error('Không tìm thấy đơn hàng.');
  const customer = await customers.findOne({ filter: { id: customerId } });
  if (!customer) throw new Error('Không tìm thấy khách hàng.');

  await orders.updateOne({
    filter: { id: orderId },
    values: { customerId, updatedAt: new Date() },
  });
});
```

- **Tuyệt đối không trộn lẫn kết nối bên ngoài**: gọi `db.repository()` hay `db.query()` ở ngoài bên trong một giao dịch sẽ chạy ngoài giao dịch đó; nếu nuốt lỗi rồi trả về bình thường có thể gây commit cục bộ.
- **Truyền `tx` xuống các tầng dưới**: khi tách dịch vụ thành nhiều phương thức hỗ trợ phối hợp với nhau, hãy truyền `tx` qua tham số. Không bao giờ lưu `tx` lên trường của một singleton hoặc đưa sang tác vụ nền để dùng lại sau khi giao dịch kết thúc.
- **Giao dịch lồng nhau tự động tạo savepoint**: gọi `tx.transaction(...)` bên trong một giao dịch sẽ tự động tạo một savepoint; ném lỗi trong callback bên trong chỉ rollback riêng savepoint đó, cho phép giao dịch bên ngoài bắt lỗi và vẫn commit các thay đổi còn lại.
- **Kết nối có tên và ranh giới liên kết nối**: dùng `db.connection('analytics').transaction(...)` cho các kết nối có tên. Nhiều kết nối cơ sở dữ liệu **không** tạo thành giao dịch phân tán; xem [Kết nối cơ sở dữ liệu ngoài](external-databases.md).
- **Cô lập bộ nhớ đệm khi sửa lược đồ**: chỉ khi giao dịch có thay đổi lược đồ bảng hoặc siêu dữ liệu, hãy truyền `{ collectionCache: 'isolated' }` để tránh siêu dữ liệu chưa commit làm ô nhiễm bộ nhớ đệm dùng chung.

## Callback sau khi commit và sau khi rollback

Khi cần vô hiệu hóa bộ nhớ đệm hoặc thông báo cho hệ thống hạ nguồn sau khi giao dịch commit, hoặc dọn dẹp tài nguyên tạm thời khi rollback, hãy đăng ký `afterCommit()` và `afterRollback()` trên kết nối giao dịch:

```ts
await db.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid' },
  });

  tx.afterCommit(async () => {
    // Giao dịch ngoài cùng đã commit và tx đã đóng; tuyệt đối không dùng lại tx tại đây
    await invalidateOrderCache(orderId);
  });
});
```

- **`tx.afterCommit(callback)`**: chỉ chạy sau khi giao dịch ngoài cùng commit. Các callback đăng ký bên trong một savepoint lồng nhau sẽ commit cùng giao dịch ngoài và bị hủy bỏ nếu savepoint đó rollback. Lệnh `transaction()` ngoài cùng chờ tất cả callback `afterCommit` hoàn tất trước khi giải quyết xong. Lỗi ném ra bên trong callback không hoàn tác dữ liệu đã commit; nếu cần ghi tiếp vào cơ sở dữ liệu bên trong callback, hãy mở một giao dịch mới qua đối tượng `db` bên ngoài.
- **`tx.afterRollback(callback)`**: nhận đối tượng lỗi và chạy khi giao dịch hoặc savepoint sở hữu nó bị rollback (kể cả khi bước commit thất bại); bị bỏ qua nếu gọi ngoài giao dịch.

> **Callback commit không bảo đảm gửi tin tin cậy**
>
> Email, lời gọi HTTP ra ngoài và tin nhắn bất đồng bộ không rollback cùng cơ sở dữ liệu, và sự cố sập tiến trình có thể khiến `afterCommit` không bao giờ chạy. Khi việc gửi đi bắt buộc phải thành công sau khi dữ liệu đã commit, hãy ghi bản ghi chờ gửi ngay cùng thao tác nghiệp vụ trong cùng một giao dịch (mô hình outbox), rồi để [Tác vụ nền](../server/jobs.md) hoặc [Máy trạng thái](../server/state-machine.md) có khả năng khôi phục xử lý gửi bất đồng bộ.

## Giao dịch và tính nhất quán đồng thời

### Giao dịch không thay thế các ràng buộc nghiệp vụ

| Yêu cầu | Cơ chế cần kết hợp cùng giao dịch |
| --- | --- |
| Khóa nghiệp vụ duy nhất | Ràng buộc duy nhất ở cơ sở dữ liệu + ánh xạ xung đột `409` |
| Tham chiếu phải trỏ tới bản ghi hợp lệ | Ràng buộc khóa ngoại và quy tắc xóa phù hợp quy tắc nghiệp vụ |
| Chống mất cập nhật do thao tác ghi đến sau | Khóa lạc quan `ifVersion` (`VERSION_CONFLICT`) hoặc khóa đồng thời |
| Chống ghi trùng lặp khi thử lại do quá thời gian chờ | Biên nhận `Idempotency-Key` trên cùng kết nối |
| Chỉ cho phép sửa bản ghi được phân quyền | Gắn `withPolicy()` lên các Repository bên trong giao dịch |

### Xử lý xung đột ràng buộc duy nhất và khóa lạc quan

Kiểm tra trùng lặp trước khi chèn vẫn để lại cửa sổ tranh chấp khi chạy đồng thời. Hãy dựa vào ràng buộc duy nhất của cơ sở dữ liệu làm tuyến phòng thủ cuối và chuyển lỗi vi phạm sang HTTP `409` bằng `isUniqueConstraintViolation()` xuất từ `@nocobase/db`:

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await tx.repository('orders').withPolicy(policy).createOne({
    values: { orderNo, amount },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'ORDER_NO_TAKEN',
      domain: 'orders',
      message: 'Mã đơn hàng này đã tồn tại.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` tự động nhận diện vi phạm ràng buộc duy nhất trên tất cả các cơ sở dữ liệu được hỗ trợ chính thức (đồng thời kiểm tra chuỗi `cause` lồng nhau), nên bạn không cần viết tay các đoạn kiểm tra mã lỗi riêng từng cơ sở dữ liệu.

Đối với xung đột cập nhật khóa lạc quan, Repository ném `VERSION_CONFLICT`, vốn được ánh xạ sang HTTP `409` (`ABORTED`); bạn chỉ cần để lỗi lan truyền tự nhiên trong hàm xử lý route (xem [Routes](../server/routes.md)).

### Chống gửi trùng lặp bằng biên nhận idempotency

Trước tình huống thử lại do lỗi mạng quá thời gian chờ hoặc thao tác nhấn gửi hai lần ngoài ý muốn từ phía giao diện, chỉ riêng giao dịch không thể ngăn cùng một yêu cầu nghiệp vụ chạy hai lần. Các route ghi chuẩn của Repository bật sẵn cơ chế bảo vệ `Idempotency-Key` theo mặc định. Với các route ghi tùy chỉnh, hãy dùng `executeIdempotentMutation()` từ `@nocobase/app-server/router` để **bản ghi biên nhận và thao tác ghi nghiệp vụ cùng commit hoặc cùng rollback nguyên tử trong cùng một giao dịch `tx`** (lỗi không để lại biên nhận mồ côi, còn các lần gửi lại đồng thời tự động đọc kết quả của lần thực thi thắng cuộc). Xem [Routes](../server/routes.md) để nắm chi tiết tích hợp, định dạng khóa và cách nối biểu mẫu phía client.

### Phân định trách nhiệm với khóa đồng thời và khóa migration

| Cơ chế | Phạm vi bảo vệ | Ranh giới và điểm vào |
| --- | --- | --- |
| **Giao dịch cơ sở dữ liệu** | Commit và rollback nguyên tử trên nhiều câu lệnh SQL thuộc một kết nối | `db.transaction()`, chỉ trong một kết nối duy nhất |
| **Ràng buộc duy nhất / khóa lạc quan** | Ngăn trùng khóa nghiệp vụ và mất cập nhật đồng thời | Ràng buộc bảng + `ifVersion` |
| **Biên nhận idempotency** | Ngăn thử lại mạng và gửi trùng lặp chạy hai lần | `executeIdempotentMutation()` + `Idempotency-Key` |
| **Khóa đồng thời** | Tuần tự hóa đoạn găng như đồng bộ hệ thống ngoài hoặc cấp phát số thứ tự | `@nocobase/app-plugin-concurrency`, có thể chuyển sang backend Redis cho triển khai nhiều bản sao; xem [Khóa đồng thời](../server/concurrency.md) |
| **Khóa migration / seed** | Ngăn nhiều tiến trình chạy migration lược đồ hoặc khởi tạo dữ liệu cùng lúc | `__nocobase_migration_lock` / `__nocobase_seed_lock`, tự động tiếp quản khi hết hạn khóa cũ; xem [Migration cơ sở dữ liệu](migrations.md) |

## Tài liệu liên quan

- Đọc ghi Repository theo chính sách quyền và khóa lạc quan (`ifVersion`): [Đọc và ghi dữ liệu với Repository](repositories.md)
- Sự kiện thay đổi dữ liệu trong giao dịch và sau khi commit: [Sự kiện thay đổi dữ liệu](events.md)
- Khóa phân tán cho đoạn xử lý tranh chấp nằm ngoài một giao dịch đơn lẻ: [Khóa đồng thời](../server/concurrency.md)
- Ghi dữ liệu HTTP bất biến (`executeIdempotentMutation`) và phản hồi lỗi xung đột: [Định tuyến](../server/routes.md)
