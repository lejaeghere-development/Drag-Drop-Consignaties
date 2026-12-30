const path = require('path');
const yargs = require('yargs');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const FriendlyErrorsWebpackPlugin = require('friendly-errors-webpack-plugin');

const options = yargs.alias('p', 'production').argv;
const isProduction = options.production;

// Backend base URL used by src/objects/api.js.
// - Production builds default to the live server.
// - Development defaults to '/api/', which the dev server proxies to a local
//   PHP server (API_PROXY_TARGET, default http://localhost:8000). If nothing is
//   running there, API calls simply fail and never reach production.
// Override either with the API_BASE_URL environment variable.
const PRODUCTION_API_BASE_URL =
  'https://drankplanner.deliveryves.be/krattenrek/';
const API_BASE_URL =
  process.env.API_BASE_URL ||
  (isProduction ? PRODUCTION_API_BASE_URL : '/api/');
const API_PROXY_TARGET = process.env.API_PROXY_TARGET || 'http://localhost:8000';

// Which backend src/objects/api.js talks to: 'php' (default, the current PHP API)
// or 'odoo' (the xx_drankplanner Odoo module, POC). Set with the BACKEND
// environment variable.
const BACKEND = process.env.BACKEND || 'php';
if (!['php', 'odoo'].includes(BACKEND)) {
  throw new Error(`Unknown BACKEND "${BACKEND}" (expected "php" or "odoo")`);
}
const IS_ODOO = BACKEND === 'odoo';

// The Odoo build only uses the xx_drankplanner routes, so no PHP API URL (and
// certainly not the production one) is compiled into it. api.js refuses any
// remaining PHP call in that build.
const COMPILED_API_BASE_URL = IS_ODOO ? '' : API_BASE_URL;

// Assets the game page does not load, left out of the Odoo build (which is
// committed in xx_drankplanner/static/app). The old single and group bottle
// images are only used by the PHP pages; their dummy.png is copied separately.
// The bottle images (singles/v2) are stored in Odoo and passed to the page as
// window.bottleImages.
const ODOO_IGNORED_ASSETS = [
  '**/.DS_Store',
  'audio/**',
  'items.*',
  'items2.*',
  'bottles/group/**',
  'bottles/singles/*.png',
  'bottles/singles/v2/**',
];
const ODOO_EXTRA_ASSETS = [
  'bottles/group/dummy.png',
  'bottles/singles/dummy.png',
];

const webpackConfig = {
  entry: {
    index: ['@babel/polyfill', path.resolve(__dirname, 'src/index.js')],
    login: ['@babel/polyfill', path.resolve(__dirname, 'src/login.js')],
    register: ['@babel/polyfill', path.resolve(__dirname, 'src/register.js')],
    forgotPassword: [
      '@babel/polyfill',
      path.resolve(__dirname, 'src/forgotPassword.js'),
    ],
    changePassword: [
      '@babel/polyfill',
      path.resolve(__dirname, 'src/changePassword.js'),
    ],
    recoverPassword: [
      '@babel/polyfill',
      path.resolve(__dirname, 'src/recoverPassword.js'),
    ],
    addressBook: [
      '@babel/polyfill',
      path.resolve(__dirname, 'src/addressBook.js'),
    ],
    customCrate: [
      '@babel/polyfill',
      path.resolve(__dirname, 'src/customCrate.js'),
    ],
  },
  output: {
    path: !isProduction
      ? path.resolve(__dirname, 'dist')
      : path.resolve(__dirname, 'dist', '[git-revision-hash]'),
    publicPath: isProduction ? './' : '/',
    filename: '[name].js',
  },
  watch: false,
  plugins: [
    new FriendlyErrorsWebpackPlugin(),

    new webpack.DefinePlugin({
      __API_BASE_URL__: JSON.stringify(COMPILED_API_BASE_URL),
      __BACKEND__: JSON.stringify(BACKEND),
    }),

    new HtmlWebpackPlugin({
      template: './index.html',
      filename: 'index.html',
      chunks: ['index'],
    }),
    new HtmlWebpackPlugin({
      template: './login.html',
      filename: 'login.html',
      chunks: ['login'],
    }),
    new HtmlWebpackPlugin({
      template: './register.html',
      filename: 'register.html',
      chunks: ['register'],
    }),
    new HtmlWebpackPlugin({
      template: './changePassword.html',
      filename: 'changePassword.html',
      chunks: ['changePassword'],
    }),
    new HtmlWebpackPlugin({
      template: './forgotPassword.html',
      filename: 'forgotPassword.html',
      chunks: ['forgotPassword'],
    }),
    new HtmlWebpackPlugin({
      template: './recoverPassword.html',
      filename: 'recoverPassword.html',
      chunks: ['recoverPassword'],
    }),
    new HtmlWebpackPlugin({
      template: './addressBook.html',
      filename: 'addressBook.html',
      chunks: ['addressBook'],
    }),
    new HtmlWebpackPlugin({
      template: './customCrate.html',
      filename: 'customCrate.html',
      chunks: ['customCrate'],
    }),
    new CopyWebpackPlugin([
      {
        from: 'assets',
        to: 'assets',
        ignore: IS_ODOO ? ODOO_IGNORED_ASSETS : [],
      },
      ...(IS_ODOO
        ? ODOO_EXTRA_ASSETS.map((file) => ({
            from: `assets/${file}`,
            to: `assets/${file}`,
          }))
        : []),
    ]),
    new CopyWebpackPlugin([
      {
        from: 'lib',
        to: 'lib',
      },
    ]),
    new CopyWebpackPlugin([
      {
        from: 'fonts',
        to: 'fonts',
      },
    ]),
    new CopyWebpackPlugin([
      {
        from: 'bottle-data',
        to: 'bottle-data',
      },
    ]),
  ],
  module: {
    rules: [
      {
        test: /\.js$/,
        use: 'babel-loader',
        exclude: /node_modules/,
      },
      {
        test: /pixi\.js/,
        use: 'expose-loader?PIXI',
      },
      {
        test: /phaser-split\.js$/,
        use: 'expose-loader?Phaser',
      },
      {
        test: /p2\.js/,
        use: 'expose-loader?p2',
      },
      {
        test: /\.(sa|sc|c)ss$/,
        use: ['style-loader', 'css-loader', 'sass-loader'],
      },
      {
        test: /\.(png|woff|woff2|eot|ttf|svg|otf)$/,
        loader: 'url-loader?limit=100000',
      },
    ],
  },

  devServer: {
    // host: "192.168.1.116",
    // host: "192.168.1.237",
    // host: "192.168.0.102", // home
    historyApiFallback: true,
    quiet: true,
    proxy: {
      '/api': {
        target: API_PROXY_TARGET,
        pathRewrite: { '^/api': '' },
        changeOrigin: true,
      },
    },
  },
};

if (!isProduction) {
  webpackConfig.devtool = 'inline-source-map';
}

module.exports = webpackConfig;
