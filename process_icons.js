const { Jimp } = require('jimp');

async function processIcons() {
    try {
        console.log("Reading icon128.png...");
        const image = await Jimp.read('icon128.png');

        // Save source for smaller icons
        const source = image.clone();

        // 1. Create 128x128 with padding (96x96 content)
        console.log("Creating padded 128x128 icon...");
        const iconContent = image.clone().resize({ w: 96, h: 96 });
        const icon128 = new Jimp({ width: 128, height: 128, color: 0x00000000 }); // Transparent 128x128
        icon128.composite(iconContent, 16, 16);
        await icon128.write('icon128_new.png');
        console.log("Saved icon128_new.png");

        // 2. Create 48x48 (Full bleed)
        console.log("Creating 48x48 icon...");
        const icon48 = source.clone().resize({ w: 48, h: 48 });
        await icon48.write('icon48.png');
        console.log("Saved icon48.png");

        // 3. Create 16x16 (Full bleed)
        console.log("Creating 16x16 icon...");
        const icon16 = source.clone().resize({ w: 16, h: 16 });
        await icon16.write('icon16.png');
        console.log("Saved icon16.png");

    } catch (err) {
        console.error("Error processing icons:", err);
        process.exit(1);
    }
}

processIcons();
