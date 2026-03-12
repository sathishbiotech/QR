document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('scratchCanvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const displayElement = document.getElementById('offerPercentage');
    const offerContent = document.getElementById('offerContent');
    
    let isDrawing = false;
    let scratchedPixels = 0;
    let isRevealed = false;

    const hasPlayed = localStorage.getItem('qrScratchPlayed');
    initGame(hasPlayed);

    function initGame(hasPlayed) {
        if (hasPlayed) {
            // User already played, show their previous result directly
            const savedOffer = localStorage.getItem('qrScratchOffer');
            displayElement.textContent = savedOffer;
            canvas.style.display = 'none'; // Hide scratch canvas
            offerContent.style.opacity = '1'; // Show offer
            
            // Update header text to indicate they already played
            const headerText = document.querySelector('.header p');
            if (headerText) {
                headerText.innerHTML = "You've already claimed this offer!<br>No more tries available.";
                headerText.style.color = "#ff00cc";
                headerText.style.fontWeight = "bold";
            }
            return; // Stop initialization of scratch behavior
        }

        // Generate random offer between 1 and 10 as requested
        const randomOffer = Math.floor(Math.random() * 10) + 1;
        displayElement.textContent = randomOffer;
        
        // Save offer early so it's ready when they finish
        window.currentRandomOffer = randomOffer; 

        // We need to wait a small amount of time for fonts/layout to settle to get correct dimensions
        setTimeout(initScratchCard, 100);
    }

    function initScratchCard() {
        // Force opacity of offer content to 1 so it's ready underneath
        offerContent.style.opacity = '1';

        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;

        // Draw the premium scratch cover
        drawCover(rect.width, rect.height);

        // Events
        canvas.addEventListener('mousedown', handleMouseDown);
        canvas.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp); // Attach to window to catch releases outside
        
        canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        window.addEventListener('touchend', handleMouseUp);
    }

    function drawCover(width, height) {
        // Base metallic gradient
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, '#93a5cf');
        gradient.addColorStop(0.5, '#e4efe9');
        gradient.addColorStop(1, '#93a5cf');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        // Add geometric pattern for texture
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 2;
        for(let i = 0; i < width + height; i += 20) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(0, i);
            ctx.stroke();
        }

        // Add text "SCRATCH HERE"
        ctx.font = '800 24px Outfit';
        ctx.fillStyle = '#4a5568';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Text shadow for depth
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;
        
        ctx.fillText('SCRATCH TO REVEAL', width / 2, height / 2);
        
        // Reset shadow for erasing
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    }

    const getPos = (e) => {
        const rect = canvas.getBoundingClientRect();
        // Handle both mouse and touch events
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        
        // Important: map client coordinates to canvas internal resolution
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    };

    const scratch = (e) => {
        if (!isDrawing || isRevealed) return;
        if (e.cancelable) e.preventDefault();
        
        const pos = getPos(e);
        
        // Erase
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        // Scratch brush size
        ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
        ctx.fill();
        
        // Check how much is scratched occasionally, not every frame for performance
        if (Math.random() < 0.1) {
            checkCompletion();
        }
    };

    function handleMouseDown(e) {
        isDrawing = true;
        scratch(e);
    }

    function handleMouseMove(e) {
        scratch(e);
    }

    function handleMouseUp() {
        if (isDrawing && !isRevealed) {
            checkCompletion();
        }
        isDrawing = false;
    }

    function handleTouchStart(e) {
        isDrawing = true;
        scratch(e);
    }

    function handleTouchMove(e) {
        scratch(e);
    }

    function checkCompletion() {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = imageData.data;
        let clearPixels = 0;
        const totalPixels = pixels.length / 4;

        // Check alpha channel
        for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i] < 128) {
                clearPixels++;
            }
        }

        const percentage = (clearPixels / totalPixels) * 100;
        
        // If more than 40% scratched, reveal the rest automatically
        if (percentage > 40 && !isRevealed) {
            revealAll();
        }
    }

    function revealAll() {
        isRevealed = true;
        canvas.style.opacity = '0';
        
        // Save to localStorage so they can't play again
        localStorage.setItem('qrScratchPlayed', 'true');
        localStorage.setItem('qrScratchOffer', window.currentRandomOffer);
        
        // Trigger confetti
        setTimeout(() => {
            triggerConfetti();
            canvas.style.display = 'none';
        }, 300);
    }

    function triggerConfetti() {
        if (typeof confetti === 'function') {
            const duration = 2000;
            const end = Date.now() + duration;

            (function frame() {
                confetti({
                    particleCount: 5,
                    angle: 60,
                    spread: 55,
                    origin: { x: 0 },
                    colors: ['#ff0000', '#00ff00', '#0000ff']
                });
                confetti({
                    particleCount: 5,
                    angle: 120,
                    spread: 55,
                    origin: { x: 1 },
                    colors: ['#ff0000', '#00ff00', '#0000ff']
                });

                if (Date.now() < end) {
                    requestAnimationFrame(frame);
                }
            }());
        }
    }
});
