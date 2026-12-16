"""
Genera los iconos de YouTube Pro: cuadrado redondeado con degradado rojo -> naranja y
un triángulo de reproducción blanco de esquinas suaves.

El triángulo se centra ópticamente: un triángulo de «play» centrado por su caja se ve
desplazado a la derecha, porque su masa está hacia el lado plano. Se coloca a medio
camino entre el centro de su caja y su centroide.

Uso:  python tools/generar_iconos.py   (desde la raíz del proyecto)
"""
import math
from PIL import Image, ImageDraw

S = 1024            # lienzo de trabajo (se reduce con LANCZOS)
MARGEN = 48         # espacio transparente alrededor del cuadrado
RADIO = 232         # redondeo del cuadrado
ALTO = 430          # alto del triángulo
ANCHO = round(ALTO * 0.866)
REDONDEO = 36       # suavizado de las esquinas del triángulo


def degradado():
    g = Image.new('RGBA', (S, S))
    px = g.load()
    c1, c2 = (255, 0, 51), (255, 138, 0)      # rojo YouTube -> naranja
    for y in range(S):
        for x in range(S):
            t = (x + y) / (2 * S - 2)
            px[x, y] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)) + (255,)
    return g


def triangulo_redondeado(d, cx, cy, ancho, alto, r, color):
    """Dibuja un triángulo que apunta a la derecha, con el punto óptico (50 % caja / 50 % centroide) en (cx, cy)."""
    izq = cx - ancho * (0.5 + 1 / 3) / 2
    p = [(izq, cy - alto / 2), (izq, cy + alto / 2), (izq + ancho, cy)]
    # incentro y radio inscrito para desplazar los lados hacia dentro r píxeles
    a = math.dist(p[1], p[2]); b = math.dist(p[0], p[2]); c = math.dist(p[0], p[1])
    per = a + b + c
    inc = ((a * p[0][0] + b * p[1][0] + c * p[2][0]) / per, (a * p[0][1] + b * p[1][1] + c * p[2][1]) / per)
    s = (a + b + c) / 2
    area = math.sqrt(max(s * (s - a) * (s - b) * (s - c), 0))
    rin = area / s
    k = (rin - r) / rin
    q = [(inc[0] + (x - inc[0]) * k, inc[1] + (y - inc[1]) * k) for x, y in p]
    d.polygon(q, fill=color)
    d.line(q + [q[0]], fill=color, width=round(2 * r), joint='curve')
    for x, y in q:
        d.ellipse((x - r, y - r, x + r, y + r), fill=color)


def crear():
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((MARGEN, MARGEN, S - MARGEN, S - MARGEN), radius=RADIO, fill=255)
    img.paste(degradado(), (0, 0), mask)
    triangulo_redondeado(ImageDraw.Draw(img), S / 2 + 10, S / 2, ANCHO, ALTO, REDONDEO, (255, 255, 255, 255))
    return img


if __name__ == '__main__':
    grande = crear()
    for n in (16, 32, 48, 128):
        grande.resize((n, n), Image.LANCZOS).save(f'icons/icon{n}.png')
    grande.resize((512, 512), Image.LANCZOS).save('docs/icon-512.png')
    print('iconos generados')
