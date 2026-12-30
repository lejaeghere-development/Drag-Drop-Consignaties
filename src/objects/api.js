import axios from 'axios';

import { Global } from './global';
import { uuid } from 'uuidv4';
import { getRackCrateQuantities } from './crate-quantities';

// Injected at build time by webpack's DefinePlugin (see webpack.config.js).
// Override with the API_BASE_URL environment variable. The fallback only
// applies when this module runs outside webpack (e.g. the Node tests).
const BASE_URL =
  typeof __API_BASE_URL__ !== 'undefined' ? __API_BASE_URL__ : '/api/';

// 'php' (default) or 'odoo' (xx_drankplanner Odoo module, POC). Injected at
// build time by webpack's DefinePlugin (BACKEND environment variable).
const IS_ODOO = typeof __BACKEND__ !== 'undefined' && __BACKEND__ === 'odoo';

// The Odoo build has no PHP API (webpack compiles an empty BASE_URL into it):
// refuse any PHP call that is not routed to Odoo yet, instead of sending it.
if (IS_ODOO) {
  axios.interceptors.request.use((config) => {
    if (/\.php(\?|$)/.test(config.url || '')) {
      return Promise.reject(
        new Error(`Not available in the Odoo build: ${config.url}`)
      );
    }
    return config;
  });
}

let imageName = null;

// Calls an Odoo JSON-RPC route of the xx_drankplanner module (same-origin,
// authenticated by the Odoo session cookie).
async function odooCall(route, params) {
  const res = await axios.post(route, {
    jsonrpc: '2.0',
    method: 'call',
    params: params || {},
    id: Date.now(),
  });
  if (res.data && res.data.error) {
    const data = res.data.error.data || {};
    throw new Error(data.message || res.data.error.message || 'Odoo error');
  }
  return res.data ? res.data.result : undefined;
}

class PayloadEncodingError extends Error {
  constructor(cause) {
    super('Unable to encode request payload');
    this.name = 'PayloadEncodingError';
    this.cause = cause;
  }
}

function encodeJsonToBase64(dataObject) {
  try {
    const jsonString = JSON.stringify(dataObject);
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Request payload must be a JSON object');
    }
    const utf8Bytes = new TextEncoder().encode(jsonString);
    let binaryString = '';
    const len = utf8Bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binaryString += String.fromCharCode(utf8Bytes[i]);
    }
    const encoded = btoa(binaryString);
    if (!encoded || atob(encoded) !== binaryString) {
      throw new Error('Invalid encoded request payload');
    }
    return encoded;
  } catch (error) {
    throw new PayloadEncodingError(error);
  }
}

async function createUser() {
  const res = await axios.post(
    `${BASE_URL}create.php`,
    {
      data: encodeJsonToBase64({
        uuid: localStorage.getItem('uuid'),
        username: localStorage.getItem('username'),
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function logout() {
  if (IS_ODOO) {
    // Leave through the Odoo logout; never resolve, so callers don't navigate
    // to the PHP login page in the meantime.
    window.location.href = '/web/session/logout?redirect=/';
    return new Promise(() => {});
  }
  const res = await axios.get(`${BASE_URL}logout.php`);
}

async function updateInfo(email, showEmpty, racks) {
  if (IS_ODOO) {
    // POC: display preferences are not stored in Odoo yet.
    return {};
  }
  const res = await axios.post(
    `${BASE_URL}update_info_status.php`,
    {
      data: encodeJsonToBase64({
        email,
        showEmpty,
        racks,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function updateHintStatus(hideChecked) {
  if (IS_ODOO) {
    // POC: the hint preference is not stored in Odoo yet.
    return {};
  }
  const res = await axios.post(
    `${BASE_URL}update_hint_status.php`,
    {
      data: encodeJsonToBase64({
        hideHint: hideChecked,
        email: window.email,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

// Returns the admin's list of disabled bottles. If the backend is unreachable
// (e.g. running the frontend locally without PHP), fall back to an empty list
// so every bottle stays enabled and the game can still start.
async function fetchCustomInfo() {
  try {
    if (IS_ODOO) {
      const data = await odooCall('/drankplanner/custom_info', {});
      return Array.isArray(data) ? data : [];
    }
    const res = await axios.get(
      `${BASE_URL}fetch_custom_info.php`,
      {},
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );
    const data = JSON.parse(window.atob(res['data']));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.warn('fetchCustomInfo failed, enabling all bottles:', error);
    return [];
  }
}

async function saveCustomInfo(customData) {
  const res = await axios.post(
    `${BASE_URL}save_custom_info.php`,
    {
      data: encodeJsonToBase64({
        customData,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function fetchAllUserAddress() {
  const res = await axios.get(
    `${BASE_URL}fetchAllUsers.php`,
    {},
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function getLatestConfig(email) {
  const res = await axios.get(
    `${BASE_URL}getLatestConfig.php`,
    {},
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function updateData() {
  Global.dataToSent['combination'] = JSON.parse(
    Global.dataToSent['combination']
  );

  Object.keys(Global.dataToSent['combination']).forEach((cData) => {
    if (Global.dataToSent['combination'][cData]) {
      Global.dataToSent['combination'][cData].forEach((cFData, index) => {
        const isCustom = Object.keys(Global.customReq).indexOf(cFData) != -1;

        if (isCustom) {
          Global.dataToSent['combination'][cData][index] =
            Global.customReq[cFData];
        }
      });
    }
  });
  Global.dataToSent['combination'] = JSON.stringify(
    Global.dataToSent['combination']
  );

  if (IS_ODOO) {
    return odooCall('/drankplanner/layout/save', {
      address_id: Global.dataToSent['addressID'],
      combination: Global.dataToSent['combination'],
      combination2: Global.dataToSent['combination2'],
      rack1Visible: Global.dataToSent['rack1Visible'],
    });
  }

  const res = await axios.post(
    `${BASE_URL}data.php`,
    {
      data: encodeJsonToBase64({
        uuid: localStorage.getItem('uuid'),
        data: Global.dataToSent,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function registerCheck(name, email, mobile, password) {
  const res = await axios.post(
    `${BASE_URL}register_check.php`,
    {
      data: encodeJsonToBase64({
        uuid: localStorage.getItem('uuid'),
        username: name,
        email: email,
        mobile: mobile,
        password: password,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function loginCheck(email, password) {
  const res = await axios.post(
    `${BASE_URL}login_check.php`,
    {
      data: encodeJsonToBase64({
        email: email,
        password: password,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function sendEmail(
  name,
  email,
  mobile,
  comments,
  vat,
  address,
  redirectUrl,
  onPrepared
) {
  const jsonDataPartial = Global.jsonData;
  const getDrinks = (crateData) => {
    const result = {};
    getRackCrateQuantities(crateData, jsonDataPartial).forEach(
      ({ key, quantity }) => {
        const bottle = jsonDataPartial.find((item) => item.bottle_key === key);
        const name = Global.customReq[key] || (bottle ? bottle.name : key);
        const volume = !Global.customReq[key] && bottle ? bottle.volume : '';
        const label = `${name} - ${volume}`;
        if (!Object.prototype.hasOwnProperty.call(result, label)) {
          result[label] = 0;
        }
        result[label] += quantity;
      }
    );
    return result;
  };
  const drinks = getDrinks(Global.crateData);
  const prevdrinks = getDrinks(Global.prevCrateData);
  Object.keys(Global.crateData).forEach((cData) => {
    if (
      Global.crateData[cData] &&
      Global.crateData[cData]['filledBottles'] &&
      Global.crateData[cData]['filledBottles'] != null
    ) {
      Global.crateData[cData]['filledBottles'].forEach((cFData, index) => {
        const isCustom = Object.keys(Global.customReq).indexOf(cFData) != -1;

        if (isCustom) {
          Global.crateData[cData]['filledBottles'][index] =
            Global.customReq[cFData];
        }
      });
    }
  });

  if (IS_ODOO) {
    // Instead of an e-mail with a screenshot: a note on the layout in Odoo.
    return odooCall('/drankplanner/order', {
      address_id: Global.addressID,
      comments: comments,
      drinks,
      prevdrinks,
      koffie: Global.koffieItems,
      prevKoffie: Global.prevkoffieItems,
    });
  }

  const data = encodeJsonToBase64({
    uid: localStorage.getItem('uuid'),
    name: name,
    imageName: imageName,
    email: email,
    mobile: mobile,
    vat: vat,
    address: address,
    comments: comments,
    redirectUrl: redirectUrl,
    drinks,
    prevdrinks,
    koffie: Global.koffieItems,
    prevKoffie: Global.prevkoffieItems,
  });
  // if (onPrepared) onPrepared();

  // const badPayload = {};
  // badPayload.self = badPayload;
  // const data = encodeJsonToBase64(badPayload);

  const res = await axios.post(
    `${BASE_URL}sendEmail.php`,
    { data },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function saveImage(base64_image) {
  if (IS_ODOO) {
    // POC: no screenshot upload; the order is recorded as a note in Odoo.
    return;
  }
  imageName = uuid();
  const blob = base64_image;

  const formData = new FormData();
  formData.append('uid', localStorage.getItem('uuid'));
  formData.append('imageName', imageName);
  formData.append('screenshot', blob, `${imageName}.png`);

  try {
    const res = await axios.post(`${BASE_URL}saveImage.php`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    const decodedResponse = JSON.parse(atob(res.data));
  } catch (error) {
    // console.error('Upload failed:', error);
  }
}

async function processForgotPassword(email) {
  const res = await axios.post(
    `${BASE_URL}forgot_password.php`,
    {
      data: encodeJsonToBase64({
        email: email,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function dorecoverPassword(tempCode, password) {
  const res = await axios.post(
    `${BASE_URL}recover_password.php`,
    {
      data: encodeJsonToBase64({
        tempCode: tempCode,
        password: password,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function getAddresBasedCombination() {
  if (IS_ODOO) {
    return odooCall('/drankplanner/layout/get', {
      address_id: Global.addressID,
    });
  }
  const res = await axios.post(
    `${BASE_URL}getAddresBasedCombination.php`,
    {
      data: encodeJsonToBase64({
        addressID: Global.addressID,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function dochangePassword(password, newPassword) {
  const res = await axios.post(
    `${BASE_URL}change_password.php`,
    {
      data: encodeJsonToBase64({
        password: password,
        newPassword: newPassword,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function addNewEmail(email, uid) {
  const res = await axios.post(
    `${BASE_URL}update_address.php`,
    {
      data: encodeJsonToBase64({
        operation: 'NEW_EMAIL',
        email,
        uid,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function addAddress(
  email,
  title,
  housenumber,
  street,
  city,
  postalcode,
  racks
) {
  const res = await axios.post(
    `${BASE_URL}update_address.php`,
    {
      data: encodeJsonToBase64({
        operation: 'ADD',
        email,
        title,
        housenumber,
        street,
        city,
        postalcode,
        racks,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function updateAddressRacks(addressID, racks) {
  const res = await axios.post(
    `${BASE_URL}update_address.php`,
    {
      data: encodeJsonToBase64({
        operation: 'UPDATE_RACKS',
        addressID: addressID,
        racks,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

async function deleteAddress(email, addressID) {
  const res = await axios.post(
    `${BASE_URL}update_address.php`,
    {
      data: encodeJsonToBase64({
        operation: 'REMOVE',
        email: email,
        addressID: addressID,
      }),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}

export {
  PayloadEncodingError,
  registerCheck,
  loginCheck,
  createUser,
  updateData,
  sendEmail,
  saveImage,
  processForgotPassword,
  dorecoverPassword,
  dochangePassword,
  fetchAllUserAddress,
  deleteAddress,
  updateAddressRacks,
  addAddress,
  addNewEmail,
  updateHintStatus,
  getLatestConfig,
  getAddresBasedCombination,
  updateInfo,
  fetchCustomInfo,
  saveCustomInfo,
  logout,
};
