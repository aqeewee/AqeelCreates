How to Add Your Compressed HandBrake MP4 Videos
=================================================

1. HandBrake Recommended Settings (keeps videos crisp & under 25-40 MB)
----------------------------------------------------------------------
- Summary tab:
  * Format: MP4 File
  * Check: Web Optimized (fast start so videos begin playing instantly)
- Dimensions tab:
  * Short-form (9:16): 1080 x 1920 (or 720 x 1280 if still over 25 MB)
  * Long-form (16:9):  1920 x 1080 (or 1280 x 720 if still over 40 MB)
- Video tab:
  * Video Encoder: H.264 (x264)
  * Framerate: Same as source (or 30 fps)
  * Constant Quality: RF 23 - 26 (higher number = smaller file size)
- Audio tab:
  * Codec: AAC, Bitrate: 128 kbps

Target sizes:
- Short-form: 5 - 15 MB (max 25 MB)
- Long-form:  10 - 25 MB (max 40 MB)
(Always keep every file well under GitHub's 100 MB limit!)


2. Exact File Names & Folders
-----------------------------
Place your exported MP4 files in these folders, then commit & push to GitHub.
Vercel will automatically deploy them and your carousels will play them right away!

Short-form videos (public/videos/short-form/):
  - short-1.mp4
  - short-2.mp4
  - short-3.mp4
  - short-4.mp4
  - short-5.mp4

Long-form videos (public/videos/long-form/):
  - long-1.mp4
  - long-2.mp4
  - long-3.mp4

Note: Any slot without an uploaded MP4 automatically falls back to its existing
poster image or colored frame with no broken video icons.
