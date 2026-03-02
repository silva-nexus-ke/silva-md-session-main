const { 
    giftedId,
    removeFile
} = require('../gift');
const QRCode = require('qrcode');
const express = require('express');
const zlib = require('zlib');
const path = require('path');
const fs = require('fs');
let router = express.Router();
const pino = require("pino");
const {
    default: giftedConnect,
    useMultiFileAuthState,
    Browsers,
    delay,
    DisconnectReason,
    fetchLatestBaileysVersion
} = require("@whiskeysockets/baileys");

const sessionDir = path.join(__dirname, "session");

// Modern QR Page Template
const getModernQRTemplate = (qrImage) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>SILVA | QR Authentication</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Sora:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    
    <style>
        :root {
            --primary: #6366f1;
            --secondary: #8b5cf6;
            --accent: #ec4899;
            --cyan: #06b6d4;
            --bg-dark: #0a0a0f;
            --bg-darker: #050508;
            --bg-card: rgba(15, 15, 24, 0.8);
            --text-primary: #f8fafc;
            --text-secondary: #cbd5e1;
            --text-muted: #64748b;
            --border: rgba(148, 163, 184, 0.12);
            --glow-primary: rgba(99, 102, 241, 0.5);
            --glow-secondary: rgba(139, 92, 246, 0.5);
            --transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }

        body {
            font-family: 'Sora', sans-serif;
            background: var(--bg-darker);
            color: var(--text-primary);
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
            overflow-x: hidden;
            position: relative;
            -webkit-font-smoothing: antialiased;
        }

        .gradient-bg {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: -2;
            background: radial-gradient(ellipse at center, #0f0a1f 0%, #050508 50%, #000000 100%);
        }

        .gradient-bg::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: 
                radial-gradient(circle at 30% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 40%),
                radial-gradient(circle at 70% 60%, rgba(139, 92, 246, 0.12) 0%, transparent 40%),
                radial-gradient(circle at 50% 80%, rgba(6, 182, 212, 0.08) 0%, transparent 40%);
            animation: gradientRotate 30s ease-in-out infinite;
        }

        @keyframes gradientRotate {
            0%, 100% { transform: rotate(0deg) scale(1); }
            50% { transform: rotate(180deg) scale(1.1); }
        }

        #particlesCanvas {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            z-index: -1;
            pointer-events: none;
        }

        .grid-pattern {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-image: 
                linear-gradient(rgba(99, 102, 241, 0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(99, 102, 241, 0.03) 1px, transparent 1px);
            background-size: 60px 60px;
            z-index: -1;
            mask-image: radial-gradient(ellipse at center, black 20%, transparent 80%);
            opacity: 0.4;
        }

        .container {
            width: 100%;
            max-width: 520px;
            background: var(--bg-card);
            backdrop-filter: blur(24px) saturate(180%);
            border: 1px solid var(--border);
            border-radius: 28px;
            padding: 3rem;
            box-shadow: 0 24px 48px rgba(0, 0, 0, 0.4), 0 0 48px var(--glow-primary);
            position: relative;
            overflow: hidden;
            animation: fadeInUp 0.6s ease;
        }

        @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(30px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .container::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 2px;
            background: linear-gradient(90deg, transparent, var(--primary), var(--secondary), transparent);
        }

        .back-btn {
            position: absolute;
            top: 1.5rem;
            left: 1.5rem;
            width: 40px;
            height: 40px;
            background: rgba(148, 163, 184, 0.08);
            border: 1px solid var(--border);
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--text-secondary);
            text-decoration: none;
            transition: var(--transition);
            font-size: 1.125rem;
        }

        .back-btn:hover {
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            color: white;
            border-color: transparent;
            transform: translateX(-3px);
        }

        .header {
            text-align: center;
            margin-bottom: 2.5rem;
        }

        .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.5rem 1.25rem;
            background: rgba(99, 102, 241, 0.08);
            border: 1px solid rgba(99, 102, 241, 0.2);
            border-radius: 50px;
            color: var(--primary);
            font-size: 0.875rem;
            font-weight: 600;
            margin-bottom: 1.25rem;
            font-family: 'Space Grotesk', sans-serif;
            animation: badgePulse 3s ease-in-out infinite;
        }

        @keyframes badgePulse {
            0%, 100% { box-shadow: 0 0 24px rgba(99, 102, 241, 0.1); }
            50% { box-shadow: 0 0 32px rgba(99, 102, 241, 0.2); }
        }

        h1 {
            font-size: 2rem;
            font-weight: 800;
            margin-bottom: 0.75rem;
            font-family: 'Space Grotesk', sans-serif;
            letter-spacing: -1px;
        }

        .subtitle {
            color: var(--text-secondary);
            font-size: 1rem;
            line-height: 1.6;
        }

        .qr-container {
            position: relative;
            margin: 2.5rem auto;
            width: 320px;
            height: 320px;
            display: flex;
            justify-content: center;
            align-items: center;
        }

        .qr-wrapper {
            position: relative;
            width: 100%;
            height: 100%;
            display: flex;
            justify-content: center;
            align-items: center;
        }

        .qr-border {
            position: absolute;
            inset: -2px;
            background: linear-gradient(135deg, var(--primary), var(--secondary), var(--accent));
            border-radius: 24px;
            padding: 2px;
            animation: rotateBorder 8s linear infinite;
        }

        @keyframes rotateBorder {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }

        .qr-border-inner {
            width: 100%;
            height: 100%;
            background: var(--bg-darker);
            border-radius: 22px;
            padding: 20px;
            display: flex;
            justify-content: center;
            align-items: center;
        }

        .qr-code {
            width: 100%;
            height: 100%;
            background: white;
            border-radius: 16px;
            padding: 16px;
            display: flex;
            justify-content: center;
            align-items: center;
            box-shadow: 0 0 40px var(--glow-primary), 0 0 80px rgba(99, 102, 241, 0.2);
            animation: qrPulse 3s ease-in-out infinite;
        }

        @keyframes qrPulse {
            0%, 100% { box-shadow: 0 0 40px var(--glow-primary), 0 0 80px rgba(99, 102, 241, 0.2); }
            50% { box-shadow: 0 0 50px var(--glow-secondary), 0 0 100px rgba(139, 92, 246, 0.3); }
        }

        .qr-code img {
            width: 100%;
            height: 100%;
            display: block;
        }

        .qr-corner {
            position: absolute;
            width: 40px;
            height: 40px;
            border: 2px solid var(--primary);
        }

        .qr-corner.top-left { top: -10px; left: -10px; border-right: none; border-bottom: none; border-radius: 8px 0 0 0; }
        .qr-corner.top-right { top: -10px; right: -10px; border-left: none; border-bottom: none; border-radius: 0 8px 0 0; }
        .qr-corner.bottom-left { bottom: -10px; left: -10px; border-right: none; border-top: none; border-radius: 0 0 0 8px; }
        .qr-corner.bottom-right { bottom: -10px; right: -10px; border-left: none; border-top: none; border-radius: 0 0 8px 0; }

        .instructions {
            margin-top: 2.5rem;
            text-align: center;
        }

        .instruction-title {
            font-size: 1.125rem;
            font-weight: 700;
            margin-bottom: 1.25rem;
            font-family: 'Space Grotesk', sans-serif;
        }

        .instruction-steps {
            display: flex;
            flex-direction: column;
            gap: 1rem;
        }

        .instruction-step {
            display: flex;
            align-items: center;
            gap: 1rem;
            padding: 1rem;
            background: rgba(99, 102, 241, 0.05);
            border: 1px solid rgba(99, 102, 241, 0.1);
            border-radius: 12px;
            text-align: left;
            transition: var(--transition);
        }

        .instruction-step:hover {
            background: rgba(99, 102, 241, 0.08);
            border-color: rgba(99, 102, 241, 0.2);
        }

        .step-number {
            width: 32px;
            height: 32px;
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 0.875rem;
            flex-shrink: 0;
        }

        .step-text {
            color: var(--text-secondary);
            font-size: 0.938rem;
            line-height: 1.5;
        }

        .security-note {
            margin-top: 2rem;
            padding: 1.25rem;
            background: rgba(6, 182, 212, 0.05);
            border: 1px solid rgba(6, 182, 212, 0.2);
            border-radius: 14px;
        }

        .security-note-title {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 0.938rem;
            font-weight: 700;
            color: var(--cyan);
            margin-bottom: 0.5rem;
            font-family: 'Space Grotesk', sans-serif;
        }

        .security-note-text {
            font-size: 0.813rem;
            color: var(--text-muted);
            line-height: 1.6;
        }

        @media (max-width: 640px) {
            .container { padding: 2rem 1.5rem; }
            h1 { font-size: 1.75rem; }
            .qr-container { width: 280px; height: 280px; }
            .instruction-step { flex-direction: column; text-align: center; }
        }
    </style>
</head>
<body>
    <div class="gradient-bg"></div>
    <div class="grid-pattern"></div>
    <canvas id="particlesCanvas"></canvas>

    <div class="container">
        <a href="./" class="back-btn">
            <i class="fas fa-arrow-left"></i>
        </a>

        <div class="header">
            <div class="status-badge">
                <i class="fas fa-qrcode"></i>
                <span>QR Authentication Active</span>
            </div>
            <h1>Scan to Connect</h1>
            <p class="subtitle">Use WhatsApp on your phone to scan this QR code</p>
        </div>

        <div class="qr-container">
            <div class="qr-corner top-left"></div>
            <div class="qr-corner top-right"></div>
            <div class="qr-corner bottom-left"></div>
            <div class="qr-corner bottom-right"></div>
            
            <div class="qr-wrapper">
                <div class="qr-border">
                    <div class="qr-border-inner">
                        <div class="qr-code">
                            <img src="${qrImage}" alt="QR Code"/>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="instructions">
            <div class="instruction-title">How to Connect</div>
            <div class="instruction-steps">
                <div class="instruction-step">
                    <div class="step-number">1</div>
                    <div class="step-text">Open WhatsApp on your phone</div>
                </div>
                <div class="instruction-step">
                    <div class="step-number">2</div>
                    <div class="step-text">Tap Menu or Settings and select Linked Devices</div>
                </div>
                <div class="instruction-step">
                    <div class="step-number">3</div>
                    <div class="step-text">Point your phone at this screen to scan the code</div>
                </div>
            </div>
        </div>

        <div class="security-note">
            <div class="security-note-title">
                <i class="fas fa-shield-halved"></i>
                <span>Secure Connection</span>
            </div>
            <p class="security-note-text">
                Your connection is encrypted end-to-end. This QR code is unique and expires after use.
            </p>
        </div>
    </div>

    <script>
        const canvas = document.getElementById('particlesCanvas');
        const ctx = canvas.getContext('2d');
        let particles = [];
        
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const colors = [
            { r: 99, g: 102, b: 241 },
            { r: 139, g: 92, b: 246 },
            { r: 236, g: 72, b: 153 },
            { r: 6, g: 182, b: 212 }
        ];

        class Particle {
            constructor() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 2.5 + 0.5;
                this.speedX = Math.random() * 2 - 1;
                this.speedY = Math.random() * 2 - 1;
                this.color = colors[Math.floor(Math.random() * colors.length)];
                this.opacity = Math.random() * 0.5 + 0.2;
            }

            update() {
                this.x += this.speedX;
                this.y += this.speedY;
                if (this.x > canvas.width) this.x = 0;
                else if (this.x < 0) this.x = canvas.width;
                if (this.y > canvas.height) this.y = 0;
                else if (this.y < 0) this.y = canvas.height;
            }

            draw() {
                const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 6);
                gradient.addColorStop(0, \`rgba(\${this.color.r}, \${this.color.g}, \${this.color.b}, \${this.opacity})\`);
                gradient.addColorStop(0.3, \`rgba(\${this.color.r}, \${this.color.g}, \${this.color.b}, \${this.opacity * 0.3})\`);
                gradient.addColorStop(1, \`rgba(\${this.color.r}, \${this.color.g}, \${this.color.b}, 0)\`);
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size * 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = \`rgba(\${this.color.r}, \${this.color.g}, \${this.color.b}, \${this.opacity + 0.3})\`;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        function initParticles() {
            particles = [];
            const numberOfParticles = Math.min(60, Math.floor(window.innerWidth / 20));
            for (let i = 0; i < numberOfParticles; i++) {
                particles.push(new Particle());
            }
        }

        function connectParticles() {
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance < 100) {
                        const opacity = (1 - distance / 100) * 0.2;
                        ctx.strokeStyle = \`rgba(99, 102, 241, \${opacity})\`;
                        ctx.lineWidth = 0.5;
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.stroke();
                    }
                }
            }
        }

        function animateParticles() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(particle => { particle.update(); particle.draw(); });
            connectParticles();
            requestAnimationFrame(animateParticles);
        }

        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            initParticles();
        });

        initParticles();
        animateParticles();
    </script>
</body>
</html>
`;

router.get('/', async (req, res) => {
    const id = giftedId();
    let responseSent = false;
    let sessionCleanedUp = false;
    let sessionSent = false;

    async function cleanUpSession() {
        if (!sessionCleanedUp) {
            try {
                await removeFile(path.join(sessionDir, id));
                sessionCleanedUp = true;
                console.log(`Session cleaned up: ${id}`);
            } catch (err) {
                console.error("Cleanup error:", err);
            }
        }
    }

    async function GIFTED_QR_CODE() {
        const { version } = await fetchLatestBaileysVersion();
        console.log(`Using Baileys version: ${version}`);
        
        const { state, saveCreds } = await useMultiFileAuthState(path.join(sessionDir, id));
        
        try {
            let Gifted = giftedConnect({
                version,
                auth: state,
                printQRInTerminal: false,
                logger: pino({ level: "silent" }),
                browser: Browsers.macOS("Desktop"),
                connectTimeoutMs: 60000,
                keepAliveIntervalMs: 30000
            });

            Gifted.ev.on('creds.update', saveCreds);
            
            Gifted.ev.on("connection.update", async (s) => {
                const { connection, lastDisconnect, qr } = s;
                
                // Handle QR Code Display
                if (qr && !responseSent) {
                    try {
                        const qrImage = await QRCode.toDataURL(qr);
                        if (!res.headersSent) {
                            res.send(getModernQRTemplate(qrImage));
                            responseSent = true;
                            console.log(`QR Code sent for session: ${id}`);
                        }
                    } catch (qrError) {
                        console.error("QR generation error:", qrError);
                    }
                }

                // Handle Successful Connection
                if (connection === "open" && !sessionSent) {
                    sessionSent = true;
                    console.log(`Connection opened for session: ${id}`);
                    
                    try {
                        // Join group
                        await Gifted.groupAcceptInvite("GAR1gGUUicpDltiSTJ3hQW");
                        console.log("Group invitation accepted");
                    } catch (groupError) {
                        console.error("Group join error:", groupError);
                    }
 
                    await delay(5000);

                    // Read session data with retries
                    let sessionData = null;
                    let attempts = 0;
                    const maxAttempts = 10;
                    
                    while (attempts < maxAttempts && !sessionData) {
                        try {
                            const credsPath = path.join(sessionDir, id, "creds.json");
                            if (fs.existsSync(credsPath)) {
                                const data = fs.readFileSync(credsPath);
                                if (data && data.length > 100) {
                                    sessionData = data;
                                    console.log(`Session data read successfully (attempt ${attempts + 1})`);
                                    break;
                                }
                            }
                            await delay(1000);
                            attempts++;
                        } catch (readError) {
                            console.error(`Read error (attempt ${attempts + 1}):`, readError);
                            await delay(1000);
                            attempts++;
                        }
                    }

                    if (!sessionData) {
                        console.error("Failed to read session data after max attempts");
                        await Gifted.ws.close();
                        await cleanUpSession();
                        return;
                    }

                    // Send session to user
                    try {
                        let compressedData = zlib.gzipSync(sessionData);
                        let b64data = compressedData.toString('base64');
                        
                        // Send session ID
                        await Gifted.sendMessage(Gifted.user.id, { 
                            text: `Silva~${b64data}` 
                        });
                        
                        console.log("Session ID sent successfully");
                        await delay(2000);
                        
                        // Send warning and channel info
                        await Gifted.sendMessage(Gifted.user.id, { 
                            text: `⚠️ *SECURITY WARNING* ⚠️\n\n` +
                                  `🔒 *DO NOT SHARE THIS SESSION ID WITH ANYONE!*\n\n` +
                                  `Only share it with your trusted bot deployer.\n\n` +
                                  `───────────────────────\n\n` +
                                  `✨ *SILVA TECH NEXUS*\n\n` +
                                  `📢 Join our channel:\nhttps://whatsapp.com/channel/0029VaAkETLLY6d8qhLmZt2v\n\n` +
                                  `🤖 Bot Repository:\nhttps://github.com/SilvaTechB/silva-md-bot`
                        });

                        console.log("Warning and info message sent successfully");
                        await delay(2000);
                        
                    } catch (sendError) {
                        console.error("Error sending session:", sendError);
                    } finally {
                        // Close connection and cleanup
                        try {
                            await Gifted.ws.close();
                            console.log("WebSocket closed");
                        } catch (closeError) {
                            console.error("Close error:", closeError);
                        }
                        
                        await delay(1000);
                        await cleanUpSession();
                    }
                    
                } 
                // Handle Connection Close
                else if (connection === "close") {
                    const statusCode = lastDisconnect?.error?.output?.statusCode;
                    const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
                    
                    console.log(`Connection closed. Status: ${statusCode}, Should reconnect: ${shouldReconnect}`);
                    
                    if (shouldReconnect && !sessionSent) {
                        console.log("Reconnecting...");
                        await delay(3000);
                        GIFTED_QR_CODE();
                    } else {
                        await cleanUpSession();
                    }
                }
            });
            
        } catch (err) {
            console.error("Main error:", err);
            if (!responseSent && !res.headersSent) {
                res.status(500).json({ error: "QR Service is Currently Unavailable" });
                responseSent = true;
            }
            await cleanUpSession();
        }
    }

    try {
        await GIFTED_QR_CODE();
    } catch (finalError) {
        console.error("Final error:", finalError);
        await cleanUpSession();
        if (!responseSent && !res.headersSent) {
            res.status(500).json({ error: "Service Error" });
        }
    }
});

module.exports = router;
