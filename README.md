# REAL MACROS

App para calcular tus calorías y macros, planear lo que comes en la semana y sumar tu ejercicio.
Funciona en el teléfono y en el computador, se instala como app y no necesita cuenta ni internet:
tus datos se quedan en tu dispositivo.

## Instalarla

Abre **https://r105z41d.github.io/real-macros/** en el teléfono:

- **Android (Chrome):** menú ⋮ → «Instalar app» o «Agregar a pantalla de inicio». También aparece un botón «Instalar app» en la pestaña Perfil.
- **iPhone (Safari):** botón Compartir → «Agregar a pantalla de inicio».
- **Computador (Chrome o Edge):** ícono de instalar en la barra de direcciones.

## Qué hace

- **Perfil:** TMB con la ecuación de Mifflin-St Jeor, gasto diario con el nivel de actividad de la FAO (o el ejercicio de cada día), objetivo para mantener, bajar o subir por ritmo (% de tu peso por semana) y reparto de proteína, grasa y carbohidratos, con el desglose de cada fórmula y un chequeo contra guías. Trae salvaguardas: no guarda objetivos de menos de 800 kcal, avisa bajo 1.200 kcal (mujeres) o 1.500 (hombres), es para mayores de 18 años y, si marcas una condición de salud (embarazo o lactancia, enfermedad renal, diabetes con insulina o sulfonilureas, trastornos de la conducta alimentaria), no pone déficit y te pide hacer el plan con tu médico o nutricionista.
- **Alimentos y recetas:** valores por 100 g o por porción de etiqueta, crudo o cocido, fibra opcional, chequeo de calorías (4·P + 4·C + 9·G) y recetas con el peso de la olla lista (con revisión de que el peso tenga sentido).
- **Día y Semana:** gramos reales contra el objetivo de cada día, fibra del día, copiar días, cambio de peso esperado y lista de gramos para preparar la comida.
- **Entreno:** el ejercicio de cada día por nombre (más de 100 actividades con su MET del Compendio de Actividades Físicas 2024), por minutos o por rounds, con un ejercicio y sus repeticiones en cada descanso.
- **Peso:** registro, promedio semanal, tendencia y mantenimiento real con la báscula (con los 7 días planeados y 3 semanas de pesajes).

## Tus datos

Se guardan solo en el navegador del dispositivo donde usas la app. Para pasarlos a otro teléfono o tener un respaldo:
Perfil → Tus datos → «Descargar copia completa», y en el otro dispositivo «Importar copia o archivo». La app te lo recuerda si pasan 30 días sin copia.

## Pruebas

Las fórmulas y las salvaguardas tienen pruebas automáticas. Con Node.js 18 o más nuevo, desde esta carpeta:

```bash
node --test tests/
```

## Fuentes

- 2024 Adult Compendium of Physical Activities (pacompendium.com).
- Mifflin y col. 1990; Frankenfield y col. 2005, comparación de ecuaciones de gasto en reposo.
- FAO/OMS/UNU 2004, necesidades de energía y niveles de actividad física.
- Guía AHA/ACC/TOS 2013 (piso de calorías); Helms y col. 2014 (ritmo para bajar); Iraki y col. 2019 (ritmo para subir); Hall y col. 2011 (las 7.700 kcal por kg).
- Morton y col. 2018 e ISSN 2017 (proteína); KDIGO 2024 (enfermedad renal); RIEN, Resolución 3803 de 2016, y OMS 2023 (grasa y fibra); AND/DC/ACSM 2016 (carbohidratos).
- NICE NG246, 2025 (relación cintura/estatura).
- Tabla de Composición de Alimentos Colombianos del ICBF y USDA FoodData Central (valores de los alimentos).

Esta app calcula estimaciones y no reemplaza a un médico ni a un nutricionista.
