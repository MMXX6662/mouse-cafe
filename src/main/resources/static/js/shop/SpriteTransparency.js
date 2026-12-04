// One supplied frame has an opaque, near-black matte. Keep the original PNG;
// remove only its edge-connected matte when decoding it for rendering.
export const MATTE_FRAME = "/assets/cafe/鼠鼠皮肤/虹彩流光调饮师动作/持杯待机1.png";

export function clearEdgeMatte(data, width, height) {
    const seen = new Uint8Array(width * height);
    const queue = new Uint32Array(width * height);
    let read = 0,
        write = 0;
    const add = (pixel) => {
        if (seen[pixel]) return;
        seen[pixel] = 1;
        const i = pixel * 4;
        if (data[i + 3] > 0 && Math.max(data[i], data[i + 1], data[i + 2]) > 24) return;
        queue[write++] = pixel;
    };
    for (let x = 0; x < width; x++) {
        add(x);
        add((height - 1) * width + x);
    }
    for (let y = 0; y < height; y++) {
        add(y * width);
        add(y * width + width - 1);
    }
    while (read < write) {
        const pixel = queue[read++],
            x = pixel % width;
        data[pixel * 4 + 3] = 0;
        if (x > 0) add(pixel - 1);
        if (x + 1 < width) add(pixel + 1);
        if (pixel >= width) add(pixel - width);
        if (pixel + width < width * height) add(pixel + width);
    }
    return write;
}
