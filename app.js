const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 7860; // Hugging Face Spaces uses port 7860

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files (for demo.html)
app.use(express.static(__dirname));

// Create downloads directory if it doesn't exist, with a fallback for containers
let downloadsDir;

// Try to create the downloads directory in the app directory
try {
    downloadsDir = path.join(__dirname, 'downloads');
    if (!fs.existsSync(downloadsDir)) {
        fs.mkdirSync(downloadsDir, { recursive: true });
    }
    // Test write permission
    const testFile = path.join(downloadsDir, 'test_write.tmp');
    fs.writeFileSync(testFile, 'test');
    fs.unlinkSync(testFile);
} catch (error) {
    // If creation in the app directory is not possible, use the temp directory
    console.log('⚠️ Could not write to the app directory, using temp directory');
    downloadsDir = path.join(os.tmpdir(), 'ytdlp_downloads');
    if (!fs.existsSync(downloadsDir)) {
        fs.mkdirSync(downloadsDir, { recursive: true });
    }
}

console.log(`📁 Downloads directory: ${downloadsDir}`);

/**
 * Schedules a file to be deleted after a specified delay.
 * @param {string} filePath - The absolute path to the file.
 * @param {number} [delay=300000] - The delay in milliseconds before deletion (defaults to 5 minutes).
 */
function scheduleFileCleanup(filePath, delay = 5 * 60 * 1000) { // 5 minutes
    setTimeout(() => {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`🗑️ Deleted file: ${path.basename(filePath)}`);
        }
    }, delay);
}

/**
 * Generates a unique hexadecimal ID for a file.
 * @returns {string} A unique 16-character hexadecimal string.
 */
function generateFileId() {
    return crypto.randomBytes(8).toString('hex');
}

/**
 * @route POST /video-info
 * @description Fetches metadata for a video from a given URL.
 * @param {object} req - The Express request object.
 * @param {object} res - The Express response object.
 * @returns {void}
 */
app.post('/video-info', async (req, res) => {
    const { url } = req.body;
    
    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    const command = `yt-dlp --dump-json "${url}"`;
    
    exec(command, (error, stdout, stderr) => {
        if (error) {
            console.error('Error:', error);
            return res.status(500).json({ error: 'Could not get video information', details: stderr });
        }
        
        try {
            const videoInfo = JSON.parse(stdout);
            res.json({
                title: videoInfo.title,
                duration: videoInfo.duration,
                uploader: videoInfo.uploader,
                view_count: videoInfo.view_count,
                thumbnail: videoInfo.thumbnail,
                formats: videoInfo.formats.map(format => ({
                    format_id: format.format_id,
                    ext: format.ext,
                    resolution: format.resolution,
                    filesize: format.filesize,
                    quality: format.quality
                }))
            });
        } catch (parseError) {
            res.status(500).json({ error: 'Error parsing video data' });
        }
    });
});

/**
 * @route POST /download
 * @description Downloads a video or audio from a given URL.
 * @param {object} req - The Express request object.
 * @param {object} res - The Express response object.
 * @returns {void}
 */
app.post('/download', async (req, res) => {
    const { url, format = 'video', quality = 'best' } = req.body;
    
    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    // Create a unique ID for the file
    const fileId = generateFileId();
    
    let command;
    
    if (format === 'audio') {
        // Download audio
        const outputTemplate = path.join(downloadsDir, `${fileId}.%(ext)s`);
        command = `yt-dlp -x --audio-format mp3 --audio-quality ${quality} -o "${outputTemplate}" "${url}"`;
    } else {
        // Download video with optimized format selection
        const outputTemplate = path.join(downloadsDir, `${fileId}.%(ext)s`);
        
        // Handle format selection to avoid warnings
        let formatFlag = '';
        if (quality === 'best') {
            formatFlag = ''; // No -f flag needed, let yt-dlp choose the best
        } else if (quality === 'worst') {
            formatFlag = '-f "worst"';
        } else {
            formatFlag = `-f "bestvideo[height<=${quality.replace('p', '')}]+bestaudio/best[height<=${quality.replace('p', '')}]"`;
        }
        
        command = `yt-dlp ${formatFlag} -o "${outputTemplate}" "${url}"`.replace(/\s+/g, ' ').trim();
    }
    
    console.log('Executing command:', command);
    
    exec(command, (error, stdout, stderr) => {
        if (error) {
            console.error('Download error:', error);
            return res.status(500).json({ error: 'Could not download video', details: stderr });
        }
        
        console.log('Result:', stdout);
        
        // Find the downloaded file with the fileId
        const files = fs.readdirSync(downloadsDir).filter(file => 
            file.startsWith(fileId)
        );
        
        if (files.length > 0) {
            const downloadedFile = files[0];
            const filePath = path.join(downloadsDir, downloadedFile);
            const stats = fs.statSync(filePath);
            
            // Schedule the file for deletion after 5 minutes
            scheduleFileCleanup(filePath);
            
            // Get video information to return in the response
            const getVideoInfoCommand = `yt-dlp --dump-json --no-download "${url}"`;
            exec(getVideoInfoCommand, (infoError, infoStdout) => {
                let videoInfo = null;
                if (!infoError) {
                    try {
                        videoInfo = JSON.parse(infoStdout);
                    } catch (e) {
                        console.log('Could not parse video information');
                    }
                }
                
                res.json({
                    success: true,
                    message: 'Video downloaded successfully',
                    fileId: fileId,
                    filename: downloadedFile,
                    originalTitle: videoInfo?.title || 'Unknown',
                    size: stats.size,
                    format: format,
                    quality: quality,
                    duration: videoInfo?.duration || null,
                    thumbnail: videoInfo?.thumbnail || null,
                    uploader: videoInfo?.uploader || null,
                    download_url: `/download-file/${downloadedFile}`,
                    direct_link: `${req.protocol}://${req.get('host')}/download-file/${downloadedFile}`,
                    expires_in: '5 minutes',
                    created_at: new Date().toISOString()
                });
            });
        } else {
            res.status(500).json({ error: 'Could not find the downloaded file' });
        }
    });
});

/**
 * @route GET /download-file/:filename
 * @description Serves a downloaded file for download.
 * @param {object} req - The Express request object.
 * @param {object} res - The Express response object.
 * @returns {void}
 */
app.get('/download-file/:filename', (req, res) => {
    const { filename } = req.params;
    const filePath = path.join(downloadsDir, filename);
    
    if (fs.existsSync(filePath)) {
        res.download(filePath);
    } else {
        res.status(404).json({ error: 'File not found' });
    }
});

/**
 * @route DELETE /delete/:filename
 * @description Deletes a downloaded file.
 * @param {object} req - The Express request object.
 * @param {object} res - The Express response object.
 * @returns {void}
 */
app.delete('/delete/:filename', (req, res) => {
    const { filename } = req.params;
    const filePath = path.join(downloadsDir, filename);
    
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        res.json({ success: true, message: 'File deleted successfully' });
    } else {
        res.status(404).json({ error: 'File not found' });
    }
});

/**
 * @route GET /status
 * @description Checks the status of the API and the installed version of yt-dlp.
 * @param {object} req - The Express request object.
 * @param {object} res - The Express response object.
 * @returns {void}
 */
app.get('/status', (req, res) => {
    exec('yt-dlp --version', (error, stdout, stderr) => {
        if (error) {
            res.json({ 
                status: 'error', 
                message: 'yt-dlp is not installed or not working',
                error: error.message 
            });
        } else {
            res.json({ 
                status: 'ok', 
                message: 'API is working normally',
                yt_dlp_version: stdout.trim()
            });
        }
    });
});

/**
 * @route GET /
 * @description Redirects to the demo HTML page.
 * @param {object} req - The Express request object.
 * @param {object} res - The Express response object.
 * @returns {void}
 */
app.get('/', (req, res) => {
    res.redirect('/demo.html');
});

/**
 * @route GET /api
 * @description Provides information about the API endpoints.
 * @param {object} req - The Express request object.
 * @param {object} res - The Express response object.
 * @returns {void}
 */
app.get('/api', (req, res) => {
    res.json({
        message: 'YouTube Downloader API',
        version: '2.0.0',
        endpoints: {
            'GET /status': 'Check API status',
            'POST /video-info': 'Get video information (body: {url})',
            'POST /download': 'Download a video (body: {url, format?, quality?})',
            'GET /downloads': 'List downloaded files',
            'GET /download-file/:filename': 'Download a file',
            'DELETE /delete/:filename': 'Delete a file'
        },
        demo: 'http://localhost:' + PORT + '/demo.html'
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 YouTube Downloader API is running at http://localhost:${PORT}`);
    console.log(`📱 Web interface: http://localhost:${PORT}`);
    console.log(`📁 Download directory: ${downloadsDir}`);
});
