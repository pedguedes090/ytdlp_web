// Test script for the YouTube Downloader API
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

const API_BASE = 'http://localhost:7860';

/**
 * Delays execution for a specified amount of time.
 * @param {number} ms - The number of milliseconds to delay.
 * @returns {Promise<void>}
 */
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Tests the status of the API.
 * @returns {Promise<void>}
 */
async function testStatus() {
    console.log('🔍 Checking API status...');
    try {
        const response = await fetch(`${API_BASE}/status`);
        const data = await response.json();
        console.log('✅ Result:', data);
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

/**
 * Tests fetching video information.
 * @param {string} url - The URL of the video to get information for.
 * @returns {Promise<void>}
 */
async function testVideoInfo(url) {
    console.log('\n📋 Getting video information...');
    try {
        const response = await fetch(`${API_BASE}/video-info`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });
        const data = await response.json();
        
        if (response.ok) {
            console.log('✅ Video information:');
            console.log(`   Title: ${data.title}`);
            console.log(`   Channel: ${data.uploader}`);
            console.log(`   Duration: ${Math.floor(data.duration / 60)}:${(data.duration % 60).toString().padStart(2, '0')}`);
            console.log(`   Views: ${data.view_count?.toLocaleString() || 'N/A'}`);
            console.log(`   Formats: ${data.formats?.length || 0}`);
        } else {
            console.error('❌ Error:', data.error);
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

/**
 * Tests downloading a video.
 * @param {string} url - The URL of the video to download.
 * @param {string} [format='video'] - The format to download ('video' or 'audio').
 * @param {string} [quality='worst'] - The quality of the video to download.
 * @returns {Promise<void>}
 */
async function testDownload(url, format = 'video', quality = 'worst') {
    console.log('\n⬇️ Downloading video...');
    try {
        const response = await fetch(`${API_BASE}/download`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url, format, quality })
        });
        const data = await response.json();
        
        if (response.ok) {
            console.log('✅ Download successful:');
            console.log(`   File: ${data.filename}`);
            console.log(`   Download link: ${API_BASE}${data.download_url}`);
        } else {
            console.error('❌ Error:', data.error);
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

/**
 * Runs all the tests.
 * @returns {Promise<void>}
 */
async function testCommandInjection() {
    console.log('\nTesting for command injection vulnerability...');
    const maliciousUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ; touch injected.txt';
    try {
        await fetch(`${API_BASE}/download`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: maliciousUrl, format: 'video', quality: 'worst' })
        });

        if (fs.existsSync('injected.txt')) {
            console.error('❌ Command injection vulnerability found!');
            fs.unlinkSync('injected.txt'); // Clean up the created file
        } else {
            console.log('✅ No command injection vulnerability found.');
        }
    } catch (error) {
        console.error('❌ Error testing command injection:', error.message);
    }
}

async function runTests() {
    console.log('🚀 Starting YouTube Downloader API tests\n');
    
    // Wait for the server to start
    await delay(2000);

    // Sample test URL (short video)
    const testUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    
    await testStatus();
    await testVideoInfo(testUrl);
    await testCommandInjection();
    
    // Uncomment the line below to test video downloads (it's best to test with short videos)
    // await testDownload(testUrl, 'video', 'worst');
    
    console.log('\n✨ Tests complete!');
}

// Run the tests if the file is executed directly
if (require.main === module) {
    runTests().catch(console.error);
}

module.exports = {
    testStatus,
    testVideoInfo,
    testDownload
};
