import API_KEY from "../.env/keys.js";

console.log(API_KEY);
getData(1)

function getData(page) {
    if (typeof page !== "number") return;
    const options = {
        method: 'GET',
        headers: {
            accept: 'application/json',
            Authorization: `Bearer ${API_KEY}`
        }
    };

    fetch(`https://api.themoviedb.org/3/movie/popular?language=en-US&page=${page}`, options)
        .then(response => {
            if (!response.ok) {
                throw new Error("Network response was not ok");
            }
            return response.json()
        })
        .then(json => {
            console.log(json)
        })
        .catch(err => console.error(err));
}
