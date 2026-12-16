# Smart_Parking

## Быстрый запуск

Нужен только Docker.

```bash
git clone https://github.com/ResTie00/Smart_Parking.git
cd Smart_Parking
docker compose up --build
```

Откройте http://localhost:8080. В этом режиме вместо живой камеры проигрывается запись
с результатами нашей модели на открытом датасете PKLot.

## Источник демо-данных

Кадры в `backend/src/main/resources/replay/` сделаны из датасета
[PKLot](https://web.inf.ufpr.br/vri/databases/parking-lot-database/)
(Almeida et al., 2015), лицензия [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Изменения: кадры уменьшены, поверх нарисованы контуры и номера мест.
