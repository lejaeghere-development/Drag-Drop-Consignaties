import axios from 'axios';

import { Global } from './global';
import { uuid } from 'uuidv4';

// const BASE_URL = 'https://deliveryves.be/krattenrek/';
// const BASE_URL = './';
const BASE_URL = 'https://www.apexexp.in/Games/Deliveryves/';

let imageName = null;

async function createUser() {
  const res = await axios.post(
    `${BASE_URL}create.php`,
    {
      data: window.btoa(
        JSON.stringify({
          uuid: localStorage.getItem('uuid'),
          username: localStorage.getItem('username'),
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          email,
          showEmpty,
          racks,
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          hideHint: hideChecked,
          email: window.email,
        })
      ),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}
async function fetchCustomInfo() {
  const res = await axios.get(
    `${BASE_URL}fetch_custom_info.php`,
    {},
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}
async function saveCustomInfo(customData) {
  const res = await axios.post(
    `${BASE_URL}save_custom_info.php`,
    {
      data: window.btoa(
        JSON.stringify({
          customData,
        })
      ),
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
function encodeJsonToBase64(dataObject) {
  // 1. Convert object to JSON string
  const jsonString = JSON.stringify(dataObject);

  // 2. Encode string into UTF-8 byte array
  const utf8Bytes = new TextEncoder().encode(jsonString);

  // 3. Convert byte array to a binary string
  let binaryString = '';
  const len = utf8Bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binaryString += String.fromCharCode(utf8Bytes[i]);
  }

  // 4. Base64 encode safely
  return btoa(binaryString);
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
      data: window.btoa(
        JSON.stringify({
          uuid: localStorage.getItem('uuid'),
          username: name,
          email: email,
          mobile: mobile,
          password: password,
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          email: email,
          password: password,
        })
      ),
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
  redirectUrl
) {
  let drinks = {};
  let prevdrinks = {};
  const jsonDataPartial = Global.jsonData;
  Object.keys(Global.crateData).forEach((key) => {
    if (Global.crateData[key]['filledBottles']) {
      for (let i = 0; i < Global.crateData[key]['filledBottles'].length; i++) {
        let _name = '';
        let _volume = '';

        let existsInSet =
          !Global.customReq[Global.crateData[key]['filledBottles'][i]];
        let existsInSet2 =
          jsonDataPartial.filter((item) => {
            return item.bottle_key == Global.crateData[key]['filledBottles'][i];
          }).length > 0;

        if (!existsInSet) {
          _name = Global.customReq[Global.crateData[key]['filledBottles'][i]];
        } else if (!existsInSet2) {
          _name = Global.crateData[key]['filledBottles'][i];
        } else {
          _name = jsonDataPartial.filter((item) => {
            return item.bottle_key == Global.crateData[key]['filledBottles'][i];
          })[0]['name'];
          _volume = jsonDataPartial.filter((item) => {
            return item.bottle_key == Global.crateData[key]['filledBottles'][i];
          })[0]['volume'];
        }

        if (Object.keys(drinks).indexOf(`${_name} - ${_volume}`) == -1) {
          drinks[`${_name} - ${_volume}`] = 0;
        }
        drinks[`${_name} - ${_volume}`] += 6;
      }
    }
  });
  Object.keys(Global.prevCrateData).forEach((key) => {
    if (Global.prevCrateData[key]['filledBottles']) {
      for (
        let i = 0;
        i < Global.prevCrateData[key]['filledBottles'].length;
        i++
      ) {
        let _name = '';
        let _volume = '';
        let existsInSet =
          !Global.customReq[Global.prevCrateData[key]['filledBottles'][i]];
        let existsInSet2 =
          jsonDataPartial.filter((item) => {
            return (
              item.bottle_key == Global.prevCrateData[key]['filledBottles'][i]
            );
          }).length > 0;
        if (!existsInSet) {
          _name =
            Global.customReq[Global.prevCrateData[key]['filledBottles'][i]];
        } else if (!existsInSet2) {
          _name = Global.prevCrateData[key]['filledBottles'][i];
        } else {
          _name = jsonDataPartial.filter((item) => {
            return (
              item.bottle_key == Global.prevCrateData[key]['filledBottles'][i]
            );
          })[0]['name'];
          _volume = jsonDataPartial.filter((item) => {
            return (
              item.bottle_key == Global.prevCrateData[key]['filledBottles'][i]
            );
          })[0]['volume'];
        }

        if (Object.keys(prevdrinks).indexOf(`${_name} - ${_volume}`) == -1) {
          prevdrinks[`${_name} - ${_volume}`] = 0;
        }
        prevdrinks[`${_name} - ${_volume}`] += 6;
      }
    }
  });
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

  const res = await axios.post(
    `${BASE_URL}sendEmail.php`,
    {
      data: window.btoa(
        JSON.stringify({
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
        })
      ),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}
async function saveImage(base64_image) {
  // imageName = uuid();
  // const res = await axios.post(
  //   `${BASE_URL}saveImage.php`,
  //   {
  //     data: window.btoa(
  //       JSON.stringify({
  //         uid: localStorage.getItem('uuid'),
  //         imageName: imageName,
  //         base64_image: base64_image,
  //       })
  //     ),
  //   },
  //   {
  //     headers: {
  //       'Content-Type': 'application/x-www-form-urlencoded',
  //     },
  //   }
  // );
  imageName = uuid();
  const blob = base64_image;

  // 1. Create a FormData instance
  const formData = new FormData();

  // 2. Append the fields exactly as PHP expects them
  formData.append('uid', localStorage.getItem('uuid'));
  formData.append('imageName', imageName);

  // 3. Append the blob.
  // The key must be 'screenshot' to match $_FILES['screenshot'] in PHP.
  // The third argument provides a filename.
  formData.append('screenshot', blob, `${imageName}.png`);

  try {
    const res = await axios.post(
      `${BASE_URL}saveImage.php`,
      formData, // Send the FormData object directly
      {
        headers: {
          // Axios sets 'multipart/form-data' automatically when it sees FormData
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    // Your PHP returns a base64 encoded JSON string
    const decodedResponse = JSON.parse(atob(res.data));
    // console.log('Upload success:', decodedResponse);
  } catch (error) {
    // console.error('Upload failed:', error);
  }
  // return JSON.parse(window.atob(res['data']));
}
async function processForgotPassword(email) {
  const res = await axios.post(
    `${BASE_URL}forgot_password.php`,
    {
      data: window.btoa(
        JSON.stringify({
          email: email,
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          tempCode: tempCode,
          password: password,
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          addressID: Global.addressID,
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          password: password,
          newPassword: newPassword,
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          operation: 'NEW_EMAIL',
          email,
          uid,
        })
      ),
    },
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );
  return JSON.parse(window.atob(res['data']));
}
//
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
      data: window.btoa(
        JSON.stringify({
          operation: 'ADD',
          email,
          title,
          housenumber,
          street,
          city,
          postalcode,
          racks,
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          operation: 'UPDATE_RACKS',
          addressID: addressID,
          racks,
        })
      ),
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
      data: window.btoa(
        JSON.stringify({
          operation: 'REMOVE',
          email: email,
          addressID: addressID,
        })
      ),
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
