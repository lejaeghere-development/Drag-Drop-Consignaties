import { sendEmail } from '../objects/api';
import { shuffle } from '../objects/array-util';
import { Global } from '../objects/global';
import { AppLoader } from '../objects/loader_2';
import { registerBottleTextures } from '../objects/bottle-group';
import { setScaleFactor } from '../objects/scale_factor';
// const jsonData = require('../../bottle-data/bottles.json');

let jsonData = null;
let asset_version = '4.2.282';
export default class Loader extends Phaser.Scene {
  constructor() {
    super({
      key: 'Loader',
    });
  }
  init() {
    setScaleFactor.call(this, true);
    this.appLoader = new AppLoader(this);
    this.appLoader.init(`${this.s3Prefix}/LoaderIcon.png`, 'greycliff-bold');
  }
  loadAssets(v) {
    this.load.image('BG', './assets/BG.png?v=1.0');
    this.load.image('coffee_bag', `./assets/coffee.png?v=${asset_version}`);
    this.load.image(
      'coffeeCounterBG',
      `./assets/coffeeCounterBG.png?v=${asset_version}`
    );

    this.load.image('arrow', './assets/arrow.png?v=1.0');
    this.load.atlas(
      'items',
      `./assets/items3.png?v=${asset_version}`,
      `./assets/items3.json?v=${asset_version}`
    );
    this.load.atlas(
      'hint',
      `./assets/hint.png?v=${asset_version}`,
      `./assets/hint.json?v=${asset_version}`
    );
    this.load.atlas(
      'generic',
      `./assets/generic.png?v=${asset_version}`,
      `./assets/generic.json?v=${asset_version}`
    );
    //  this.load.plugin('rexdropshadowpipelineplugin', 'https://raw.githubusercontent.com/rexrainbow/phaser3-rex-notes/master/dist/rexdropshadowpipelineplugin.min.js', true);
    // The Odoo page (xx_drankplanner) passes the bottle images stored in Odoo as
    // window.bottleImages (bottle_key -> URL); drinks without one get the dummy.
    const bottleImages = window.bottleImages || null;
    jsonData.forEach((json) => {
      if (json['bottle_key'].length > 0) {
        const url = bottleImages
          ? bottleImages[json['bottle_key']] ||
            `./assets/bottles/singles/dummy.png?v=${asset_version}`
          : `./assets/bottles/singles/v2/${json['bottle_key']}.png?v=${asset_version}`;
        this.load.image(`${json['bottle_key']}_single`, url);
        // this.load.image(
        //   `${json['bottle_key']}_group`,
        //   `./assets/bottles/group/${json['bottle_key']}.png?v=1.0`
        // );
      }
    });

    this.load.image(
      `dummy_single`,
      `./assets/bottles/singles/dummy.png?v=${asset_version}`
    );
    this.load.image(
      `dummy_group`,
      `./assets/bottles/group/dummy.png?v=${asset_version}`
    );
    this.load.plugin(
      'rextoggleswitchplugin',
      'https://raw.githubusercontent.com/rexrainbow/phaser3-rex-notes/master/dist/rextoggleswitchplugin.min.js',
      true
    );
    this.load.on('complete', () => {
      registerBottleTextures(this.textures);
      if (!window.isLoggedIn) {
        window.hideHint = localStorage.getItem('hideHint');
      }
      this.scene.start('Game');
    });
    this.load.start();
  }
  create() {
    fetch(`./bottle-data/bottles.json?v=${asset_version}`)
      .then((response) => response.json())
      .then((data) => {
        // Use the JSON data here
        jsonData = data;
        Global.jsonData = jsonData;
        Global.jsonData.forEach((data) => {
          data['bottle_img'] = data['bottle_key'];
        });
        this.loadAssets();
      })
      .catch((error) => {
        console.error('Error fetching JSON:', error);
      });
  }
}
