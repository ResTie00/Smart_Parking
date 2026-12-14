async function getJson(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Ошибка HTTP: ${response.status}`);
    }

    return response.json();
}

export function getLots() {
    return getJson('/api/v1/lots');
}

export function getSpots(lotId) {
    return getJson(`/api/v1/lots/${lotId}/spots`);
}
