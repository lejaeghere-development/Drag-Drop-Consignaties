import axios from 'axios';

import { Global } from './global';
import { uuid } from 'uuidv4';
import { getRackCrateQuantities } from './crate-quantities';

// Injected at build time by webpack's DefinePlugin (see webpack.config.js).
// Override with the API_BASE_URL environment variable. The fallback only
// applies when this module runs outside webpack (e.g. the Node tests).
const BASE_URL =
  typeof __API_BASE_URL__ !== 'undefined' ? __API_BASE_URL__ : '/api/';

let imageName = null;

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
  const res = await axios.get(`${BASE_URL}logout.php`);
}

async function updateInfo(email, showEmpty, racks) {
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
