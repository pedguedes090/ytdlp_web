# YouTube Downloader API v2.1 🎬

A modern API for downloading videos from YouTube and other platforms using yt-dlp and Node.js, featuring an integrated video player and automatic cleanup.

## ✨ New Features (v2.1)

- 🎥 **Integrated Video Player** - Watch videos directly on the web after downloading.
- 🎵 **Audio Player** - Listen to music directly for MP3 files.
- 🆔 **File ID System** - Filenames are converted to unique IDs for easier management.
- ⏰ **Auto Cleanup** - Files are automatically deleted after 5 minutes to save space.
- 🔗 **Direct Link** - Easy-to-use direct links and a copy link feature.
- 📱 **Modern UI** - A beautiful, responsive, and user-friendly interface.
- 🚫 **"Downloaded Files" section removed** - Focus on the live viewing/listening experience.

## 🚀 Installation and Setup

### 1. Install dependencies
```bash
# Install yt-dlp
pip install yt-dlp

# Install FFmpeg (for audio processing)
# On Windows (using winget)
winget install ffmpeg
# On macOS (using Homebrew)
brew install ffmpeg
# On Debian/Ubuntu
sudo apt-get install ffmpeg

# Install Node.js dependencies
npm install
```

### 2. Run the application
```bash
npm start
```

### 3. Open the application
Navigate to: **http://localhost:3000**

## 🎯 How to Use

1. **Enter the URL** of a video from YouTube or another website.
2. **Select the quality** (best, worst, 720p, 480p, 360p).
3. **Choose the format** (Video or Audio MP3).
4. **View information** to check the video before downloading.
5. **Download** and watch/listen directly on the web.
6. **Copy the link** or download to your device if needed.

## 🎨 Interface

### Input Section
- URL input with validation.
- Dropdown for quality selection.
- Radio buttons for format.
- Buttons to view information and download.

### Preview Section
- Video thumbnail.
- Detailed information (title, duration, views, uploader).
- Number of available formats.

### Download Results
- **Video**: HTML5 video player with controls.
- **Audio**: Audio player with a visualizer.
- File information (ID, size, format, expiration time).
- Buttons to download and copy the link.

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------|
| GET | `/status` | Check the API status. |
| POST | `/video-info` | Get video information. |
| POST | `/download` | Download a video/audio. |
| GET | `/download-file/:filename` | Stream a file. |
| DELETE | `/delete/:filename` | Delete a file (admin). |

## 📦 Response Structure

### Download Response
```json
{
  "success": true,
  "message": "Video downloaded successfully",
  "fileId": "abc123def456",
  "filename": "abc123def456.mp4",
  "originalTitle": "Video Title",
  "size": 12345678,
  "format": "video",
  "quality": "worst",
  "duration": 213,
  "thumbnail": "https://...",
  "uploader": "Channel Name",
  "download_url": "/download-file/abc123def456.mp4",
  "direct_link": "http://localhost:3000/download-file/abc123def456.mp4",
  "expires_in": "5 minutes",
  "created_at": "2025-08-02T09:51:58.204Z"
}
```

## ⚡ Technical Features

### Auto Cleanup System
- Files are automatically deleted after 5 minutes.
- Saves server space.
- Avoids the accumulation of junk files.

### File ID System
- Random 16-character hex ID.
- Avoids filename conflicts.
- Better security.

### Video/Audio Streaming
- Integrated HTML5 player.
- Support for multiple formats.
- Full player controls.

## 🌐 Supported Websites

Thousands of websites are supported by yt-dlp, including:
- YouTube, TikTok, Facebook, Instagram
- Twitter, Vimeo, Twitch, Dailymotion
- And thousands more...

## 📁 Project Structure

```
ytdlp/
├── app.js              # Main API server
├── demo.html           # Modern web interface
├── config.json         # Application configuration
├── package.json        # Dependencies
├── README.md           # Documentation
├── test.js             # Test scripts
└── downloads/          # Temporary directory (auto cleanup)
```

## 🛠️ Configuration

Edit `config.json`:
```json
{
  "autoCleanup": {
    "enabled": true,
    "fileLifetime": 300000
  },
  "features": {
    "videoPlayer": true,
    "audioPlayer": true,
    "directDownload": true,
    "copyLink": true
  }
}
```

## 🔐 Security

- Random file IDs.
- Auto cleanup avoids long-term storage.
- CORS protection.
- Input validation.

## 🚨 Important Notes

- ⚠️ Files are **automatically deleted after 5 minutes**.
- 💾 Download to your device if you want to store them long-term.
- 🌐 For personal and educational use only.
- 📞 Comply with the copyright regulations of each website.

## API Endpoint Details

### 1. Check Status
- **GET** `/status`
- Checks the API and the version of yt-dlp.

### 2. Get Video Information
- **POST** `/video-info`
- Body: `{ "url": "https://youtube.com/watch?v=..." }`
- Returns detailed information about the video.

### 3. Download Video
- **POST** `/download`
- Body: 
  ```json
  {
    "url": "https://youtube.com/watch?v=...",
    "format": "video", // or "audio"
    "quality": "best"  // or "worst", "720p", etc.
  }
  ```

### 4. Download a File
- **GET** `/download-file/:filename`
- Downloads a file from the server.

### 5. Delete a File
- **DELETE** `/delete/:filename`
- Deletes a file from the server.

## Example Usage

### Get Video Information:
```javascript
fetch('http://localhost:3000/video-info', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
  })
})
.then(res => res.json())
.then(data => console.log(data));
```

### Download a Video:
```javascript
fetch('http://localhost:3000/download', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    format: 'video',
    quality: 'best'
  })
})
.then(res => res.json())
.then(data => console.log(data));
```

### Download Audio Only:
```javascript
fetch('http://localhost:3000/download', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    format: 'audio',
    quality: '192'
  })
})
.then(res => res.json())
.then(data => console.log(data));
```

## Notes

- Downloaded files are saved in the `downloads/` directory.
- The API supports all websites that yt-dlp supports.
- Video quality can be specified as: 'best', 'worst', '720p', '480p', etc.
- For audio, quality can be '0' (best), '9' (worst), or a bitrate like '192' or '320'.
