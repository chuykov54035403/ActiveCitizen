import os
from dotenv import load_dotenv
import httpx
from typing import List, Dict, Optional

# Загружаем переменные из .env файла
load_dotenv()

DADATA_TOKEN = os.getenv("DADATA_TOKEN", "")
DADATA_URL = "https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/address"


class DaDataService:
    """Сервис для работы с DaData API"""
    
    def __init__(self):
        self.token = DADATA_TOKEN
        self.url = DADATA_URL
    
    async def _request(self, query: str, count: int = 10, **kwargs) -> List[Dict]:
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Authorization": f"Token {self.token}"
        }
        
        body = {
            "query": query,
            "count": count,
            "locations": [{"country": "Россия"}],
            "restrict_value": True,
            **kwargs
        }
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(self.url, json=body, headers=headers, timeout=10.0)
                if response.status_code == 200:
                    data = response.json()
                    return data.get("suggestions", [])
                return []
            except Exception as e:
                print(f"DaData API error: {e}")
                return []
    
    async def suggest_cities(self, query: str) -> List[Dict]:
        """Подсказки городов"""
        return await self._request(
            query,
            from_bound={"value": "city"},
            to_bound={"value": "city"}
        )
    
    async def suggest_cities_with_regions(self, query: str) -> List[Dict]:
        """Подсказки городов с областями/краями"""
        suggestions = await self._request(
            query,
            from_bound={"value": "area"},
            to_bound={"value": "city"},
            count=15
        )
        # Также ищем города
        city_suggestions = await self._request(
            query,
            from_bound={"value": "city"},
            to_bound={"value": "city"},
            count=15
        )
        
        # Объединяем и убираем дубликаты
        seen = set()
        result = []
        for s in city_suggestions + suggestions:
            city = s.get("data", {}).get("city")
            if city and city not in seen:
                seen.add(city)
                result.append(s)
        
        return result[:10]
    
    async def suggest_districts(self, city: str, query: str = "") -> List[Dict]:
        """Подсказки районов в городе"""
        locations = [{"city": city, "country": "Россия"}]
        
        body = {
            "query": query or city,
            "count": 20,
            "locations": locations,
            "from_bound": {"value": "area"},
            "to_bound": {"value": "area"},
            "restrict_value": True
        }
        
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Authorization": f"Token {self.token}"
        }
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(self.url, json=body, headers=headers, timeout=10.0)
                if response.status_code == 200:
                    data = response.json()
                    return data.get("suggestions", [])
                return []
            except Exception as e:
                print(f"DaData API error: {e}")
                return []
    
    async def suggest_address(self, query: str, city: str = None, district: str = None) -> List[Dict]:
        """Подсказки адресов"""
        locations = []
        if city:
            loc = {"city": city, "country": "Россия"}
            if district:
                loc["area"] = district
            locations.append(loc)
        
        return await self._request(query, locations=locations, count=10)
    
    async def get_full_address(self, address: str) -> Optional[Dict]:
        """Получить полную информацию об адресе"""
        suggestions = await self._request(address, count=1)
        if suggestions:
            return suggestions[0].get("data", {})
        return None


# Синхронная версия для FastAPI
def sync_suggest_cities(query: str) -> List[str]:
    """Получить список городов (синхронно)"""
    import requests
    
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Token {DADATA_TOKEN}"
    }
    
    body = {
        "query": query,
        "count": 10,
        "from_bound": {"value": "city"},
        "to_bound": {"value": "city"},
        "locations": [{"country": "Россия"}],
        "restrict_value": True
    }
    
    try:
        response = requests.post(DADATA_URL, json=body, headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            cities = []
            for s in data.get("suggestions", []):
                city = s.get("data", {}).get("city")
                if city:
                    # Формируем строку с регионом если есть
                    region = s.get("data", {}).get("region")
                    if region:
                        cities.append(f"{city} ({region})")
                    else:
                        cities.append(city)
            return cities
    except Exception as e:
        print(f"DaData API error: {e}")
    
    return []


def sync_suggest_districts(city: str, query: str = "") -> List[str]:
    """Получить список районов города (синхронно)"""
    import requests
    
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Token {DADATA_TOKEN}"
    }
    
    # Используем поиск с city_area/city_district
    search_query = query if query else " "
    body = {
        "query": search_query,
        "count": 30,
        "locations": [{"city": city, "country": "Россия"}],
        "from_bound": {"value": "city_area"},
        "to_bound": {"value": "city_district"},
        "restrict_value": True
    }
    
    try:
        response = requests.post(DADATA_URL, json=body, headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            districts = []
            for s in data.get("suggestions", []):
                # Получаем район из разных полей
                district = s.get("data", {}).get("city_district")
                if not district:
                    district = s.get("data", {}).get("city_area")
                if district:
                    # Убираем суффикс "р-н" для чистоты
                    district = district.replace(" р-н", "").strip()
                    districts.append(district)
            return list(set(districts))  # Убираем дубликаты
    except Exception as e:
        print(f"DaData API error: {e}")
    
    return []


def sync_suggest_addresses(query: str, city: str = None, district: str = None) -> List[Dict]:
    """Получить подсказки адресов (синхронно)"""
    import requests
    
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": f"Token {DADATA_TOKEN}"
    }
    
    locations = []
    if city:
        loc = {"city": city, "country": "Россия"}
        if district:
            loc["area"] = district
        locations.append(loc)
    
    body = {
        "query": query,
        "count": 10,
        "locations": locations if locations else [{"country": "Россия"}],
        "restrict_value": True
    }
    
    try:
        response = requests.post(DADATA_URL, json=body, headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            result = []
            for s in data.get("suggestions", []):
                d = s.get("data", {})
                # Формируем краткий адрес
                parts = []
                if d.get("city"):
                    parts.append(d["city"])
                if d.get("area"):
                    parts.append(d["area"])
                if d.get("street"):
                    parts.append(d["street"])
                if d.get("house"):
                    parts.append(f"д. {d['house']}")
                if d.get("flat"):
                    parts.append(f"кв. {d['flat']}")
                
                result.append({
                    "value": s.get("value"),
                    "short_address": ", ".join(parts),
                    "city": d.get("city"),
                    "district": d.get("area"),
                    "street": d.get("street"),
                    "house": d.get("house"),
                    "flat": d.get("flat")
                })
            return result
    except Exception as e:
        print(f"DaData API error: {e}")
    
    return []
