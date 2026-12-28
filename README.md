# SayItLikeUS — Chuyển Tiếng Anh Dở Tệ Thành Chuẩn Đời Sống Mỹ

Web app giúp người Việt biến những câu tiếng Anh còn cứng, sai ngữ pháp hoặc dịch sát chữ thành cách nói **tự nhiên trong đời sống Mỹ**, kèm so sánh từng từ và giải thích chi tiết bằng tiếng Việt.

## Tính năng nổi bật

- **4 sắc thái tiếng Anh Mỹ cho mỗi câu**:
  - **Đời sống Mỹ (Everyday US)** — Cách người Mỹ nói hằng ngày.
  - **Thân mật (Casual)** — Thoải mái, tự nhiên với bạn bè (`stuck in traffic`, `hang out`, `wanna`, `my bad`).
  - **Công sở Mỹ (US Workplace)** — Lịch sự, ấm áp, đúng văn hóa công sở Mỹ.
  - **Nhắn tin (Texting / DM)** — Gọn gàng chuẩn iMessage / Slack.
- **So sánh từng chỗ sửa (Word-by-Word Diff)** & **Điểm độ tự nhiên Mỹ (`0–100`)**.
- **Giải thích bằng tiếng Việt** phân loại rõ: *Ngữ pháp*, *Từ vựng Mỹ*, *Cụm động từ*, *Tự nhiên hơn* kèm cụm từ đáng học thuộc và mẹo giao tiếp Mỹ.
- **2 chế độ xử lý (Engine)**:
  - **Local Smart Engine (mặc định, miễn phí, chạy offline)**: Gồm bộ câu lỗi kinh điển và hơn 50 luật chỉnh ngữ pháp & collocation chuẩn Mỹ.
  - **Gemini AI (`gemini-helium` / `gemini-4-neon`)**: Nhập Gemini API Key trong phần Cài đặt (lưu cục bộ trên trình duyệt) để viết lại chuyên sâu mọi câu dài, phức tạp.
- **Nghe phát âm giọng Mỹ (`en-US`)** ở tốc độ `1.0x` và `0.75x Chậm`, nhập bằng giọng nói, lưu lịch sử và **Sổ tay câu chuẩn Mỹ** (xuất file `.txt`).

## Chạy cục bộ trên máy (tùy chọn)

Không cần cài đặt thư viện ngoài — chỉ cần Python 3:

```bash
python server.py 8765
```

Sau đó mở trình duyệt tại `http://127.0.0.1:8765`.
Nếu muốn bật sẵn Gemini AI từ biến môi trường:

```bash
GEMINI_API_KEY=your_api_key python server.py 8765
```
