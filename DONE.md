# ĐÃ XONG: Phòng thí nghiệm sân vườn

## Tóm tắt
Trang web có 8 thí nghiệm sinh học 3D kiểu low-poly. Học sinh tự làm thí nghiệm bằng tay: kéo thả dụng cụ, bấm vào
vật, quan sát, rồi đọc kết luận. Giao diện bằng tiếng Việt. Có thể chơi bằng chuột, bằng ngón tay hoặc chỉ bằng bàn
phím. Trang đạt WCAG 2.1 AA theo các bài kiểm tra tự động. Sau lần mở đầu tiên, trang dùng được khi không có mạng
(PWA). Mọi âm thanh được tạo trực tiếp bằng Web Audio, không dùng tệp âm thanh nào. Công nghệ: SvelteKit 2, Svelte 5
và three.js. Trang được dựng sẵn thành tệp tĩnh để đăng lên GitHub Pages.

1. Các yếu tố cần thiết cho sự sống và phát triển của thực vật (cây đậu xanh)
2. Trao đổi khí, nước và chất khoáng của thực vật với môi trường (cây xanh trong chậu)
3. 5 yếu tố cần thiết cho sự sống của động vật (gà con)
4. Trao đổi nước, không khí và thức ăn của động vật với môi trường (chuột bạch)
5. Cơ quan sinh sản của thực vật có hoa và quá trình tạo quả, hạt (hoa cà chua)
6. Sự hình thành cây con từ hạt, rễ, thân và lá của thực vật
7. Sinh sản và vòng đời của động vật đẻ trứng (bướm)
8. Sinh sản và vòng đời của heo

Mọi nhiệm vụ trong GOAL.md đã được đánh dấu xong. `npm run verify` thoát với mã 0 tại commit 6d78a7b, commit cuối
cùng có thay đổi mã; các commit sau nó chỉ sửa tài liệu. Hướng dẫn cho giáo viên nằm trong HUONG-DAN.txt, nhật ký
công việc nằm trong HANDOFF.md, còn các bài học rút ra nằm trong lessons.md.

## Số liệu cuối cùng (29/11/2026, `npm run verify` tại 6d78a7b)
- svelte-check: 0 lỗi, 0 cảnh báo (cảnh báo cũng bị tính là lỗi).
- Vitest: 261 bài kiểm tra trong 16 tệp, tất cả đều đạt.
- Build cho GitHub Pages, rồi 6 bài kiểm tra đường dẫn gốc chạy trên bản build đó (37,9 giây).
- Playwright (Chromium): 100 bài kiểm tra trên trình duyệt, tất cả đều đạt ngay lần chạy đầu (27,3 phút, 4 luồng).
  Trên cả 8 thí nghiệm, các bài này kiểm tra: axe-core, phóng to 200 %, màn hình rộng 320 px, giãn chữ, chơi bằng
  chuột, bằng ngón tay và chỉ bằng bàn phím (có cả những lần thả sai), dùng khi không có mạng, đếm những gì còn sót
  lại sau khi làm lại từ đầu, và âm thanh không bị vỡ tiếng.
- Lighthouse 13.6, chế độ di động, đạt mọi ngân sách trong lighthouserc.json:
  - Trang chủ: 100 / 100 / 100 / 100 (Hiệu suất / Hỗ trợ tiếp cận / Các phương pháp hay nhất / SEO) ở cả ba lần đo.
    FCP và LCP 0,9 giây, TBT 0 ms, CLS 0. JavaScript tải lúc đầu, không tính three.js: 57,4 kB gzip (ngân sách
    60 kB).
  - 8 trang thí nghiệm: Hiệu suất lần lượt 95, 94, 100, 94, 94, 95, 94, 94 (thí nghiệm 1 đến 8); ba điểm còn lại đều
    là 100. FCP 1,1 giây, LCP 3,0 đến 3,1 giây (thí nghiệm 3: 1,1 giây), TBT 39 đến 52 ms, CLS tối đa 0,002.

## Những gì chưa kiểm tra được
- Trang đăng thật trên GitHub Pages: kho chưa có remote. Thay vào đó, bản build cho Pages được chạy thử bằng vite
  preview dưới đường dẫn gốc của kho.
- GPU thật trong Lighthouse: Chromium của Lighthouse không có WebGL, nên các trang thí nghiệm được đo với thẻ "không
  có 3D". Trong các bài kiểm tra trên trình duyệt, cảnh 3D được vẽ bằng SwiftShader (vẽ bằng CPU).
- Điện thoại, máy tính bảng thật và các trình duyệt khác: chỉ dùng Chromium, với kích thước màn hình và thao tác chạm
  giả lập.
- Trình đọc màn hình thật: axe-core và tên dễ tiếp cận mà các bài kiểm tra dùng để tìm nút được dùng thay.
- Nghe thật: bài kiểm tra âm thanh chỉ đo độ lớn; chưa có ai nghe thử.

## Cách chạy
- Cần Node 24 (bản mà workflow đăng trang dùng) và npm.
- Chạy `npm install`, rồi `npx playwright install --with-deps chromium` (cần cho các bài kiểm tra trên trình duyệt và
  cho Lighthouse).
- `npm run dev`: bản phát triển tại http://localhost:5173.
- `npm run build` rồi `npm run preview`: chạy bản build dùng thật.
- `npm run verify`: chạy mọi bài kiểm tra theo thứ tự svelte-check, Vitest, build, các bài kiểm tra đường dẫn gốc
  (base path), Playwright và Lighthouse. Lệnh chỉ thoát với mã 0 khi mọi bước đều đạt. Trên máy này lệnh mất khoảng
  34 phút; đặt `PW_WORKERS=4` để chạy nhiều bài kiểm tra cùng lúc hơn. Báo cáo Lighthouse được ghi vào
  logs/lighthouse/.

## Cách đăng lên GitHub Pages
- Đẩy mã lên nhánh `main` của một kho trên GitHub. Workflow .github/workflows/deploy.yml sẽ chạy svelte-check và
  Vitest, build với đường dẫn gốc của kho, rồi đăng trang lên. Cũng có thể chạy tay workflow này trong tab Actions.
- Chỉ cần làm một lần trong phần cài đặt của kho: Settings > Pages > Build and deployment > Source: GitHub Actions.
- Kho này chưa có remote nên chưa có gì được đẩy lên. Thay cho bước đó, bản build cho Pages đã được kiểm tra bằng
  vite preview dưới đường dẫn gốc /phong-thi-nghiem-san-vuon: trang chủ, một liên kết đi thẳng vào một thí nghiệm,
  tải lại trang ở liên kết đó, và trang báo lỗi khi địa chỉ không tồn tại.

## Nên xem trước trong "FOR THE OWNER TO REVIEW" (HANDOFF.md)
1. "Logic vs PART 2": sáu chỗ mà logic khác với mô tả trong PART 2. Ứng dụng và các bài kiểm tra làm theo logic,
   còn giao diện lấp những chỗ thiếu. Ví dụ: ở thí nghiệm 1, điểm của các nguyên nhân được cộng dồn; ở thí nghiệm 8,
   chọn heo đực hay heo cái trước đều được.
2. Các mục "Storyboard": những dữ kiện tôi đã tự giả định, những dữ kiện trong lời văn có vẻ đáng ngờ (vẫn giữ
   nguyên), những câu có thể nghe quá trẻ con (có gợi ý cách viết, chưa sửa) và những câu chữ mới tôi đã phải thêm.
3. Các lựa chọn riêng của từng thí nghiệm: các mục "Experiment 1 (2.8)" và các mục "choices made by the builder" của
   thí nghiệm 2 đến 8 (3.2 đến 3.8). Đó là những lựa chọn về hình ảnh, cách chơi và câu chữ mà đề bài chưa nói rõ.
4. "Open across experiments at the end of batch 3": những thay đổi ở phần khung dùng chung mà người dựng đã đề nghị
   nhưng tôi chưa làm, vì làm muộn thì cả tám thí nghiệm đều phải đổi theo. Ví dụ: toast cho con trỏ đi xuyên qua,
   nút thông tin trên thẻ dụng cụ.
5. Lighthouse trên các trang thí nghiệm: Chromium không giao diện của Lighthouse không có WebGL, nên các trang này
   được đo với thẻ "không có 3D", và LCP, CLS ở đó chỉ là cảnh báo. Hiệu năng 3D thật được đo bằng ngân sách thời
   gian khung hình trong các bài kiểm tra trên trình duyệt.
6. npm audit: ba phát hiện, đều nằm trong chính SvelteKit 2. Không phát hiện nào khai thác được trên một trang tĩnh,
   và chỉ SvelteKit 3 mới sửa được.
7. Git: các thay đổi của chủ dự án trong .gitignore và run-agent.sh được để nguyên, chưa commit.
