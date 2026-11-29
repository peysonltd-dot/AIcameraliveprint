(function (root) {
    'use strict';

    const SPEC = Object.freeze({width:2278,height:3189,widthMm:192.86,heightMm:270,dpi:300,logoUrls:Object.freeze(['assets/health/print-nckuh.webp','assets/health/print-tma.webp','assets/health/print-clinic.webp'])});

    function loadImageFromBlob(blob, label = '圖片') {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(blob);
            const image = new Image();
            let settled = false;
            const finish = error => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                image.onload = image.onerror = null;
                URL.revokeObjectURL(url);
                if (error) { image.src = ''; reject(error); }
                else resolve(image);
            };
            const timer = setTimeout(() => finish(new Error(`${label}讀取超過 15 秒，請重試`)), 15000);
            image.onload = () => finish();
            image.onerror = () => finish(new Error(`${label}載入失敗，請檢查連線後重試`));
            image.src = url;
        });
    }

    async function fetchImage(url, label = '圖片', signal, cache = 'no-store') {
        let blob;
        {
            const response = await fetch(url, { cache, signal });
            if (!response.ok) throw new Error(`${label}下載失敗（${response.status}）`);
            blob = await response.blob();
            if (!blob.size) throw new Error(`${label}內容為空，請重試`);
        }
        return loadImageFromBlob(blob, label);
    }

    function removeConnectedWhiteBackground(image) {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth || image.width;
        canvas.height = image.naturalHeight || image.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = imageData.data;
        const width = canvas.width;
        const height = canvas.height;
        const count = width * height;
        const visited = new Uint8Array(count);
        const queue = new Int32Array(count);
        let head = 0;
        let tail = 0;

        function isWhiteBackground(index) {
            const offset = index * 4;
            const r = pixels[offset];
            const g = pixels[offset + 1];
            const b = pixels[offset + 2];
            const a = pixels[offset + 3];
            if (a === 0) return true;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const distance = Math.hypot(255 - r, 255 - g, 255 - b);
            return distance <= 100 && max - min <= 38;
        }

        function enqueue(index) {
            if (visited[index] || !isWhiteBackground(index)) return;
            visited[index] = 1;
            queue[tail++] = index;
        }

        for (let x = 0; x < width; x++) {
            enqueue(x);
            enqueue((height - 1) * width + x);
        }
        for (let y = 1; y < height - 1; y++) {
            enqueue(y * width);
            enqueue(y * width + width - 1);
        }

        while (head < tail) {
            const index = queue[head++];
            const x = index % width;
            const y = (index / width) | 0;
            pixels[index * 4 + 3] = 0;
            if (x > 0) enqueue(index - 1);
            if (x + 1 < width) enqueue(index + 1);
            if (y > 0) enqueue(index - width);
            if (y + 1 < height) enqueue(index + width);
        }

        // Feather only the pale pixels touching the removed background. This keeps
        // enclosed white details while avoiding a JPEG-white halo around the figure.
        for (let pass = 0; pass < 2; pass++) {
            const newlyTransparent = [];
            for (let y = 1; y < height - 1; y++) {
                for (let x = 1; x < width - 1; x++) {
                    const index = y * width + x;
                    const offset = index * 4;
                    if (pixels[offset + 3] === 0) continue;
                    const touchesBackground = pixels[(index - 1) * 4 + 3] === 0 ||
                        pixels[(index + 1) * 4 + 3] === 0 ||
                        pixels[(index - width) * 4 + 3] === 0 ||
                        pixels[(index + width) * 4 + 3] === 0;
                    if (!touchesBackground) continue;
                    const r = pixels[offset];
                    const g = pixels[offset + 1];
                    const b = pixels[offset + 2];
                    const max = Math.max(r, g, b);
                    const min = Math.min(r, g, b);
                    if (min < 185 || max - min > 42) continue;
                    const alpha = Math.max(0, Math.min(255, Math.round((255 - min) / 70 * 255)));
                    pixels[offset + 3] = Math.min(pixels[offset + 3], alpha);
                    if (alpha < 12) newlyTransparent.push(index);
                }
            }
            newlyTransparent.forEach(index => { pixels[index * 4 + 3] = 0; });
        }

        ctx.putImageData(imageData, 0, 0);
        return canvas;
    }

    // Measure visible artwork, not the source canvas or isolated JPEG specks.
    // A small analysis canvas keeps this work bounded even for high-resolution downloads.
    function getPortraitBounds(character) {
        const analysis = document.createElement('canvas');
        const ratio = Math.min(1, 640 / Math.max(character.width, character.height));
        analysis.width = Math.max(1, Math.round(character.width * ratio));
        analysis.height = Math.max(1, Math.round(character.height * ratio));
        const w = analysis.width, h = analysis.height;
        const ctx = analysis.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(character, 0, 0, w, h);
        const pixels = ctx.getImageData(0, 0, w, h).data;
        const seen = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        const components = [];
        let largest = 0;
        for (let start = 0; start < w * h; start++) {
            if (seen[start] || pixels[start * 4 + 3] <= 20) continue;
            let head = 0, tail = 1, left = w, right = -1, top = h, bottom = -1;
            queue[0] = start;
            seen[start] = 1;
            while (head < tail) {
                const index = queue[head++], x = index % w, y = Math.floor(index / w);
                left = Math.min(left, x); right = Math.max(right, x);
                top = Math.min(top, y); bottom = Math.max(bottom, y);
                for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) {
                    for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
                        const next = ny * w + nx;
                        if (!seen[next] && pixels[next * 4 + 3] > 20) {
                            seen[next] = 1;
                            queue[tail++] = next;
                        }
                    }
                }
            }
            components.push({ left, right, top, bottom, size: tail });
            largest = Math.max(largest, tail);
        }
        analysis.width = analysis.height = 0;
        if (!largest) throw new Error('未找到可合成的人物');
        const threshold = Math.max(8, largest * 0.002);
        let left = w, right = -1, top = h, bottom = -1;
        for (const part of components) {
            if (part.size < threshold && part.size !== largest) continue;
            left = Math.min(left, part.left); right = Math.max(right, part.right);
            top = Math.min(top, part.top); bottom = Math.max(bottom, part.bottom);
        }
        // One analysis pixel of padding retains the anti-aliased silhouette.
        const x = Math.max(0, left - 1) * character.width / w;
        const y = Math.max(0, top - 1) * character.height / h;
        return {
            x, y,
            width: Math.min(w, right + 2) * character.width / w - x,
            height: Math.min(h, bottom + 2) * character.height / h - y
        };
    }

    function getPortraitPlacement(bounds) {
        const scale = Math.min(SPEC.height * 0.74 / bounds.height, SPEC.width * 0.86 / bounds.width);
        const width = bounds.width * scale, height = bounds.height * scale;
        return { x: (SPEC.width - width) / 2, y: SPEC.height * 0.78 - height, width, height };
    }

    function checkCancelled(signal) {
        if (signal && signal.aborted) throw new DOMException('已取消下載', 'AbortError');
    }

    // Logo paper is neutral white, including the enclosed areas of round marks.
    // Preserve the supplied colors and lettering; do not redraw logos with AI.
    function prepareLogo(image) {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth || image.width;
        canvas.height = image.naturalHeight || image.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const p = data.data;
        for (let i = 0; i < p.length; i += 4) {
            const min = Math.min(p[i], p[i + 1], p[i + 2]);
            const max = Math.max(p[i], p[i + 1], p[i + 2]);
            if (min >= 240 && max - min <= 16) p[i + 3] = 0;
        }
        ctx.putImageData(data, 0, 0);
        return canvas;
    }

    let logosPromise;
    function getLogos() {
        if (!logosPromise) {
            logosPromise = Promise.all(SPEC.logoUrls.map((url, i) =>
                fetchImage(url, ['成大醫院 Logo', '醫師公會 Logo', '診所協會 Logo'][i], undefined, 'force-cache')
                    .then(prepareLogo)
            )).catch(error => { logosPromise = null; throw error; });
        }
        return logosPromise;
    }

    function drawLogos(ctx, logos) {
        const widths = [0.38, 0.16, 0.16].map(n => n * SPEC.width);
        const gap = SPEC.width * 0.055;
        let x = (SPEC.width - widths.reduce((a,b) => a+b, 0) - gap * 2) / 2;
        const centerY = SPEC.height * 0.89;
        logos.forEach((logo, i) => {
            const h = logo.height * widths[i] / logo.width;
            ctx.drawImage(logo, x, centerY - h / 2, widths[i], h);
            x += widths[i] + gap;
        });
    }

    function crc32(bytes) {
        let crc = 0xffffffff;
        for (const byte of bytes) {
            crc ^= byte;
            for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
        }
        return (crc ^ 0xffffffff) >>> 0;
    }

    async function addPngResolution(blob, dpi = SPEC.dpi) {
        const source = new Uint8Array(await blob.arrayBuffer());
        const pixelsPerMeter = Math.round(dpi / 0.0254);
        const type = new TextEncoder().encode('pHYs');
        const data = new Uint8Array(9);
        const view = new DataView(data.buffer);
        view.setUint32(0, pixelsPerMeter);
        view.setUint32(4, pixelsPerMeter);
        data[8] = 1;
        const chunk = new Uint8Array(4 + 4 + 9 + 4);
        const chunkView = new DataView(chunk.buffer);
        chunkView.setUint32(0, 9);
        chunk.set(type, 4);
        chunk.set(data, 8);
        chunkView.setUint32(17, crc32(new Uint8Array([...type, ...data])));
        const parts = [source.subarray(0, 8)];
        let offset = 8;
        let inserted = false;
        let outputLength = 8;
        while (offset + 12 <= source.length) {
            const chunkLength = new DataView(source.buffer, source.byteOffset + offset, 4).getUint32(0);
            const end = offset + 12 + chunkLength;
            if (end > source.length) throw new Error('PNG 檔案損毀');
            const chunkType = String.fromCharCode(
                source[offset + 4], source[offset + 5], source[offset + 6], source[offset + 7]
            );
            const currentChunk = source.subarray(offset, end);
            if (chunkType !== 'pHYs') {
                parts.push(currentChunk);
                outputLength += currentChunk.length;
            }
            if (chunkType === 'IHDR' && !inserted) {
                parts.push(chunk);
                outputLength += chunk.length;
                inserted = true;
            }
            offset = end;
            if (chunkType === 'IEND') break;
        }
        const output = new Uint8Array(outputLength);
        let writeOffset = 0;
        for (const part of parts) {
            output.set(part, writeOffset);
            writeOffset += part.length;
        }
        return new Blob([output], { type: 'image/png' });
    }

    function canvasToBlob(canvas) {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('PNG 輸出超過 45 秒，請稍後重試')), 45000);
            try {
                canvas.toBlob(blob => {
                    clearTimeout(timer);
                    if (blob) resolve(blob);
                    else reject(new Error('PNG 建立失敗'));
                }, 'image/png');
            } catch (error) { clearTimeout(timer); reject(error); }
        });
    }

    async function compose(imageUrl, options = {}) {
        const notify = typeof options.onProgress === 'function' ? options.onProgress : () => {};
        checkCancelled(options.signal);
        notify('取得高清原圖與 Logo…');
        const [characterImage, logos] = await Promise.all([
            fetchImage(imageUrl, '角色原圖', options.signal), getLogos()
        ]);
        checkCancelled(options.signal);
        notify('人物置中與合成中…');
        await new Promise(resolve => setTimeout(resolve, 0));
        let character, composite;
        try {
            character = removeConnectedWhiteBackground(characterImage);
            const bounds = getPortraitBounds(character);
            const placement = getPortraitPlacement(bounds);
            composite = document.createElement('canvas');
            composite.width = SPEC.width; composite.height = SPEC.height;
            const ctx = composite.getContext('2d'); ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(character, bounds.x, bounds.y, bounds.width, bounds.height,
                placement.x, placement.y, placement.width, placement.height);
            drawLogos(ctx, logos);
            checkCancelled(options.signal);
            notify('輸出高清 PNG…');
            await new Promise(resolve => setTimeout(resolve, 0));
            const blob = await addPngResolution(await canvasToBlob(composite));
            checkCancelled(options.signal);
            return blob;
        } finally {
            if (character) character.width = character.height = 0;
            if (composite) composite.width = composite.height = 0;
        }
    }

    root.HealthPrintComposer = { SPEC, compose, removeConnectedWhiteBackground, getPortraitBounds, getPortraitPlacement, addPngResolution };
})(typeof window !== 'undefined' ? window : globalThis);
