import requests

url = "https://my-api.plantnet.org/v2/identify/all?api-key=2b10WH3UY9kYSawATHj3EVU6nO"
try:
    r = requests.get(url)
    print("PlantNet GET:", r.status_code, r.text)
except Exception as e:
    print("PlantNet err:", e)

url2 = "https://api.plant.id/v2/identify"
try:
    r2 = requests.post(url2, headers={"Api-Key": "2b10WH3UY9kYSawATHj3EVU6nO"}, json={"images": []})
    print("Plant.Id POST:", r2.status_code, r2.text)
except Exception as e:
    print("Plant.Id err:", e)
