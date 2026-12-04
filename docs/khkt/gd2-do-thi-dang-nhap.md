# GĐ2 – Câu hỏi ban giám khảo có thể hỏi: Đồ thị hàm số và đăng nhập

## Câu 1: Thầy cô gõ công thức `a*x + b`, máy vẽ thành đường thế nào?

Máy đọc công thức thành một **cây phép tính**: gốc là phép cộng, một nhánh là `a*x`, nhánh kia là `b`. Sau đó máy thay x bằng rất nhiều giá trị, tính y cho từng giá trị, rồi nối các điểm lại.

```mermaid
graph TD
    P["+"] --> M["×"]
    P --> B[b]
    M --> A[a]
    M --> X[x]
```

Công thức chỉ được đọc một lần. Khi kéo thanh trượt, máy chỉ tính lại, không đọc lại.

## Câu 2: Cho người dùng gõ công thức có nguy hiểm không?

Có, nếu làm ẩu. Cách dễ nhất là để trình duyệt "chạy" luôn dòng chữ đó như một đoạn chương trình, nhưng khi ấy kẻ xấu gõ được cả lệnh đánh cắp tài khoản. Chúng em không làm vậy: công thức chỉ được phép chứa số, chữ, ngoặc và phép tính, và được đọc bằng thư viện toán học math.js thành cây phép tính như trên.

*Minh chứng:* [`expression.ts`](../../frontend/src/features/graph2d/expression.ts).

## Câu 3: Đồ thị có chỗ dốc đứng như y = 1/x thì vẽ sao cho đúng?

Chỗ đường cong uốn mạnh thì máy lấy điểm dày hơn, chỗ thẳng thì lấy thưa. Ở chỗ đồ thị đứt (x = 0 với y = 1/x), máy không nối hai nhánh lại bằng một nét thẳng đứng sai. Phần này do thư viện JSXGraph đảm nhận; chúng em đã đọc cách nó làm và ghi lại trong [`docs/research/jsxgraph.md`](../research/jsxgraph.md).

## Câu 4: Mật khẩu của học sinh được giữ thế nào?

Máy chủ không lưu mật khẩu. Nó lưu một **dấu vân tay** của mật khẩu, tính bằng thuật toán BCrypt. Từ dấu vân tay không tính ngược ra mật khẩu được. BCrypt cố ý chạy chậm, nên kẻ trộm được database cũng không thử nổi hàng triệu mật khẩu mỗi giây.

## Câu 5: Đăng nhập một lần rồi dùng cả buổi, vậy có an toàn không?

Sau khi đăng nhập, em nhận hai "vé". Vé ngắn dùng để gọi máy chủ và hết hạn sau 15 phút. Vé dài chỉ dùng để đổi vé ngắn mới, và **mỗi lần đổi là vé dài cũ bị huỷ**. Nếu ai đó đánh cắp vé dài và đem đổi, máy chủ sẽ thấy một vé đã huỷ bị dùng lại, và lập tức đăng xuất mọi thiết bị của tài khoản đó.

*Minh chứng:* test "tái sử dụng token đã thu hồi thì cắt sạch mọi phiên" trong [`RefreshTokenServiceTests`](../../backend/src/test/java/vn/mathlab/auth/RefreshTokenServiceTests.java).
