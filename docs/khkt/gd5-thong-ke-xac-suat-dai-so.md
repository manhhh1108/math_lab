# GĐ5 – Câu hỏi ban giám khảo có thể hỏi: Xác suất, thống kê và đại số

## Câu 1: Máy tính chỉ làm theo lệnh, sao gieo xúc xắc ngẫu nhiên được?

Máy dùng số **giả ngẫu nhiên**. Nó bắt đầu từ một con số gọi là **hạt giống**, rồi trộn liên tục để ra số tiếp theo. Dãy số trông lộn xộn và các mặt ra đều nhau, nhưng cùng hạt giống thì luôn ra cùng một dãy.

Mỗi em có một hạt giống riêng nên kết quả khác nhau. Hạt giống được gửi kèm bài nộp, nên có thể gieo lại đúng dãy đó để kiểm tra.

*Minh chứng:* [`SeededRandom.ts`](../../frontend/src/core/random/SeededRandom.ts) và [`RepeatedTrial.ts`](../../frontend/src/core/probability/RepeatedTrial.ts).

## Câu 2: Gieo 10.000 lần mà mặt 6 không ra đúng 1/6, vậy chương trình có sai không?

Không. Tần số chỉ **tiến gần** xác suất, hiếm khi bằng đúng. Gieo 100 lần, tần số thường lệch khoảng 4 phần trăm; gieo 10.000 lần chỉ còn khoảng 0,4 phần trăm. Muốn sai lệch nhỏ đi 10 lần thì phải gieo nhiều gấp 100 lần.

Đường biểu diễn bên phải cho thấy điều này: lúc đầu lên xuống mạnh, về sau gần như nằm ngang.

## Câu 3: Kéo bốn tam giác thì chứng minh được định lí Pythagore sao?

Hình vuông lớn có cạnh a + b và không đổi. Bốn tam giác chỉ trượt đi, không to ra hay nhỏ lại, và không đè lên nhau. Vì vậy phần còn trống luôn có cùng diện tích.

```mermaid
graph LR
    A["Lúc đầu: phần trống là c²"] -->|dời bốn tam giác| B["Lúc sau: phần trống là a² + b²"]
    B --> C["c² = a² + b²"]
```

Hình vẽ giúp tìm ra ý tưởng. Lập luận đúng với mọi a, b vì không dùng tới số đo cụ thể nào.

## Câu 4: Phần mềm có chấm được tư duy của học sinh không?

Không, và chúng em cố ý không làm vậy. Phần mềm chỉ đưa ra **dấu hiệu** cho thầy cô:

- Em giải thích dự đoán của mình thế nào.
- Em dự đoán sai nhưng kết luận đúng, tức là có thể đã đổi suy nghĩ.
- Mỗi lần thử em đổi một yếu tố hay đổi nhiều yếu tố cùng lúc.

Thử nhiều hay ít không nói lên em hiểu bài tới đâu. Thầy cô dùng dấu hiệu để biết nên hỏi thêm em nào.

*Minh chứng:* [`thinking.ts`](../../frontend/src/features/classroom/thinking.ts).

## Câu 5: Nhật ký thử nghiệm để làm gì, khi hình đã thay đổi ngay trên màn hình?

Mắt chỉ thấy lần thử hiện tại. Nhật ký đặt các lần thử cạnh nhau và tô đậm số đã thay đổi, nên dễ nhận ra quy luật. Đây cũng là cách làm của nhà khoa học: mỗi lần đổi một yếu tố, ghi lại rồi so sánh.

Thầy cô thấy được nhật ký này khi em nộp bài.
