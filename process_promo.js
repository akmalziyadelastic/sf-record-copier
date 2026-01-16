const { Jimp } = require('jimp');

async function processPromoImages() {
    try {
        console.log("Processing Small Promo Tile...");
        const smallPromo = await Jimp.read('small_promo_tile.png');
        await smallPromo.resize({ w: 440, h: 280 }).write('small_promo_tile_440x280.png');
        console.log("Saved small_promo_tile_440x280.png");

        console.log("Processing Marquee Promo Tile...");
        const marqueePromo = await Jimp.read('marquee_promo_tile.png');
        await marqueePromo.resize({ w: 1400, h: 560 }).write('marquee_promo_tile_1400x560.png');
        console.log("Saved marquee_promo_tile_1400x560.png");

    } catch (err) {
        console.error("Error processing promo images:", err);
        process.exit(1);
    }
}

processPromoImages();
