# GĐ3 – Câu hỏi ban giám khảo có thể hỏi: Hình học phẳng động

## Câu 1: Khi kéo một đỉnh tam giác, làm sao máy biết phải vẽ lại những gì?

Mỗi đối tượng ghi nhớ nó được dựng từ những đối tượng nào. Trung điểm M của AB có "cha" là A và B. Khi kéo A, chương trình đi theo các mối quan hệ này để tìm mọi đối tượng phụ thuộc vào A, và chỉ tính lại những đối tượng đó.

```mermaid
graph LR
    A --> M[Trung điểm M]
    B --> M
    A --> N[Trung điểm N]
    C --> N
    M --> MN[Đoạn MN]
    N --> MN
```

Thứ tự tính rất quan trọng: phải có M và N rồi mới tính được MN. Chúng em dùng **thuật toán Kahn**: luôn chọn đối tượng không còn phải chờ "cha" nào. Nhờ vậy MN chỉ được tính đúng một lần, dù A ảnh hưởng tới nó qua hai đường.

*Minh chứng:* [`DependencyGraph.ts`](../../frontend/src/core/geometry/DependencyGraph.ts) và test "đồ thị hình thoi" trong file test bên cạnh.

## Câu 2: Các em dùng thư viện JSXGraph, vậy phần nào là của các em?

JSXGraph chỉ làm hai việc: vẽ hình lên màn hình và báo học sinh vừa kéo điểm tới đâu. Phần toán do chúng em tự viết: quan hệ phụ thuộc, giao điểm, phân giác, giữ điểm trên đường, đo góc và diện tích.

Cách kiểm chứng: thư mục [`core/geometry`](../../frontend/src/core/geometry/) không có dòng nào gọi tới JSXGraph, và các test của nó chạy được mà không cần vẽ hình.

## Câu 3: Làm sao các em chắc chắn tổng ba góc luôn là 180° chứ không phải máy ghi sẵn số 180?

Chương trình đo từng góc từ tọa độ ba đỉnh, rồi cộng lại. Số 180 không được ghi sẵn trong phần tính toán. Test tự động kéo đỉnh A tới nhiều vị trí, kể cả khi tam giác rất dẹt, và tổng vẫn là 180°.

Số đo trên màn hình được làm tròn tới 0,1°, nên nếu tự cộng ba số đang hiện thì có thể lệch một chút. Chúng em nói rõ điều này trong đề bài. Cần nhấn mạnh với học sinh rằng thí nghiệm giúp **phát hiện** quy luật, còn muốn khẳng định thì phải **chứng minh**; lời giải thích cuối bài gợi ý cách chứng minh đó.

## Câu 4: Sao không cho học sinh kéo hình và xem số đo ngay từ đầu?

Nếu thấy số đo trước, các em sẽ chép lại kết quả thay vì dự đoán. Ở bước Dự đoán, hình bị khóa và số đo được ẩn. Sau khi chọn dự đoán, các em phải kéo hình ít nhất 3 lần thì mới sang được bước Quan sát.

## Câu 5: Nếu hai đường thẳng trở thành song song thì giao điểm của chúng đi đâu?

Giao điểm không còn tồn tại, nên chương trình ẩn nó cùng mọi đối tượng dựng từ nó. Khi hai đường cắt nhau trở lại, tất cả hiện lại đúng chỗ. Chương trình không báo lỗi và không vẽ điểm ở vị trí sai.

*Minh chứng:* test "giao điểm biến mất khi nằm ngoài đoạn, rồi hiện lại" trong [`construction.test.ts`](../../frontend/src/core/geometry/construction.test.ts).
