import {baseUrl, getToken} from "./utils.js";

const sendCode = async (phoneNumber) => {
    try {
        const res = await fetch(`${baseUrl}/v1/auth/send`, {
            method: 'POST',
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({"phone": `${phoneNumber}`})
        });
        return res.ok;
    } catch (error) {
        console.error(error);
    }
}

const verifyOtp = async (phoneNumber, otp) => {
    try {
        const res = await fetch(`${baseUrl}/v1/auth/verify`, {
            method: 'POST',
            headers: {
                "content-type": "application/json"
            },
            body: JSON.stringify({"phone": `${phoneNumber}`, otp: `${otp}`})
        });
        return res.ok ? (await res.json()).data.token : false;
    } catch (error) {
        console.error(error);
    }
}

const getMe = async () =>{
    const token = getToken();

    if (!token || token.length === '') return;

    try {
        const res = await fetch(`${baseUrl}/v1/auth/me`, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        return (await res.json()).data?.user;
    } catch (error) {
        console.error(error);
    }
}

const isLogin = async () => {
    return !!(await getMe());
}

const verifyUser = async (nationalCode) => {
    try {
        const res = await fetch(`${baseUrl}/v1/user/identity`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${getToken()}`,
                "content-type": "application/json"
            },
            body: JSON.stringify({nationalCode})
        });

        return res.ok;

    } catch (error) {
        console.error(error);
    }
}

export {
    sendCode,
    verifyOtp,
    getMe,
    isLogin,
    verifyUser
}