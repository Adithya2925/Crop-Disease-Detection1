import requests

url = "https://my-api.plantnet.org/v2/identify/all?api-key=2b10WH3UY9kYSawATHj3EVU6nO"
r = requests.post(url)
print("PlantNet:", r.status_code, r.text)

url2 = "https://plant.id/api/v3/identification"
r2 = requests.post(url2, headers={"Api-Key": "2b10WH3UY9kYSawATHj3EVU6nO"}, json={})
print("Plant.id 3:", r2.status_code, r2.text)
