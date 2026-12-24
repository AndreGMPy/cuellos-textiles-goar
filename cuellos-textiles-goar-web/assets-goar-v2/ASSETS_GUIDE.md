# Cuellos y Textiles GOAR · Biblioteca visual v2

## Selección para la web

Las rutas de `manifest.json` parten de esta carpeta. El manifiesto es una lista. Cada registro identifica el WebP por ID, dimensiones en píxeles y peso en bytes. Claude puede elegir los archivos de publicación por `estado` y `uso`. Evitar copiar en bloque los PNG originales, las hojas de revisión y las propuestas al directorio público. El material generado ilustra diseños y combinaciones. No acredita existencias, composición, medidas, procedencia ni tiempos de entrega.

| Sección | IDs | Criterio de uso |
|---|---|---|
| Portada | 37 o 38 | Título y botón sobre el área libre izquierda. Usar una sola escena por página. |
| Portada móvil | 53 o 54 | Corresponden a 37 y 38 respectivamente. Colocar el texto arriba y conservar la base del encuadre. |
| Componentes | 1–11, 13–17, 19–21, 23–24, 26 | Mostrar la pieza completa, con ajuste contain. Los IDs 8 y 9 ilustran personalización con ejemplos genéricos. |
| Prendas de referencia | 28–31 | Mantener el encuadre vertical y evitar cortar mangas o bajos. |
| Materiales y proceso | 39–44 | Mesa, macros, conos, muestrario y editorial. Son escenas de estudio. No identificarlas como instalaciones, inventario o pedidos reales. |
| GOAR Design Studio | 45–49 | Bases aisladas para cuello liso, rayado, doble, cinta y pretina. Preservar alfa, proporción y luminosidad al aplicar color. |
| Detalles de Studio | 50–52 | Canalé, punto fino y relieve geométrico. Verificar uniones antes de mosaicar. La escala visual no equivale a una galga. |
| Historia y contacto | 55 | Foto original de fachada recuperada sin recodificar de `64d0c17`, ruta histórica `img/fachada-taller-goar.webp`. |

En elementos puramente decorativos usar alt vacío si el texto adyacente ya comunica la misma información. En fichas usar el alt descriptivo del manifiesto. Para decisiones de compra solicitar una muestra física. Las pantallas y la iluminación cambian el tono percibido.

## Criterio comercial

**A · Líneas existentes.** El [repositorio de GOAR](https://github.com/AndreGMPy/cuellos-textiles-goar) contiene el [catálogo base](https://github.com/AndreGMPy/cuellos-textiles-goar/blob/64d0c17/cuellos-textiles-goar-web/index.html). Las secciones de servicios, productos y precios respaldan cuellos escolares, deportivos, lisos, personalizados, dobles y con relieve, cintas lisas o con franjas para pants y chamarras, pretinas dobles, puños, hombro y playeras tejidas. El estado `catalogo-existente` corresponde a esa familia. Confirmar el color, corte, relieve, construcción y técnica de letras de cada pedido. El ID 21 ilustra el nombre comercial “hilo 3/30”. Verificar título y sistema de numeración en la ficha del proveedor.

**B · Revisión del propietario.** Filtrar siempre por estado, incluso dentro de las carpetas de producto. Mantener fuera de venta las siguientes referencias hasta obtener muestra y autorización.

- 12 y 18. Validar repetición del motivo, número de colores, reverso y estabilidad de bordes.
- 22 y 25. Confirmar pretina rayada y venta del juego coordinado, además de elasticidad y concordancia de tonos.
- 27. El catálogo muestra la playera marina rayada. Aprobar la variante lisa.
- 32–36. Suéter, chaleco, bufanda, panel jacquard y colección de puntadas son propuestas. Revisar patronaje, dimensiones tras lavado, remallado, terminación y coste por pieza.

## Maquinaria y límites de la evidencia

La [reseña de SHIMA SEIKI, página 3](https://www.shimaseiki.com/images/company/profile/company_e2023.pdf#page=3) identifica la SES122-FF en la historia de sus rectilíneas computarizadas. Distingue la tecnología WHOLEGARMENT para prendas sin costuras. No se encontró un manual de fábrica de la unidad de GOAR.

La [ficha técnica de Kyowa, apartado SES122FF/124FF](https://www.kyowasyoukai.com/new/ses/) describe tejido con forma por piezas, control digital de puntada DSCS, carro compacto, carrera variable y mecanismo de inicio de pieza. Agrupa versiones FF en 5, 7, 8, 10, 12, 14, 16, 18 y 22 G. Es una lista de opciones de familia. El [inventario independiente de Pinder](https://www.pinderassetsolutions.com/wp-content/uploads/2024/01/Knitting-Website-Catalogue.pdf#page=3) registra ejemplares SES122FF de 5, 7 y 10 G. Ninguna de esas referencias determina la galga instalada en Moroleón.

En los recursos revisados no aparece una placa, fotografía de máquina o documento técnico que confirme modelo, número de sistemas, fonturas, ancho útil, alimentadores o accesorios del taller. La imagen de fondo histórica contiene componentes e hilos. El catálogo acredita oferta comercial, sin vincular las piezas a una máquina concreta.

Antes de cotizar desarrollos, revisar placa y manual de cada unidad. Ensayar algodón, acrílico o mezclas solo como candidatos, según título, cabos, torsión, tensión y galga. Para canalé, letras, rombos y jacquard comprobar programa, selección de agujas, transferencias, colores por pasada, flotantes y recuperación tras lavado. Para prendas completas confirmar también unión de paneles, costuras, remates y acabado. Evitar anunciar fabricación integral sin costuras o compatibilidad universal.

## Archivos de trabajo

Los PNG en `originales/` conservan la resolución de generación. El WebP de fachada procede del proyecto. Los archivos en `previews/` son hojas de contacto por categoría. Los prompts por ID en `prompts.json` documentan la dirección de arte. `pendientes.json` recoge solo faltantes de producción. El estado comercial se consulta por separado en el manifiesto.

