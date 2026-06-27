import {baseUrl} from "./utils.js";

const getSocials = async () => {
    try {
        const res = await fetch(`${baseUrl}/v1/social/`);
        return await res.json();
    }catch (error){
        console.error(error);
    }
}

export {
    getSocials
}