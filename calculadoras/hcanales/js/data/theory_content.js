/**
 * Base de conocimiento didáctico de HCanales Web (ES modules, cero dependencias).
 * Contiene el glosario técnico, la teoría con ecuaciones en formato KaTeX LaTeX
 * y la matriz de clasificación de perfiles de flujo gradualmente variado (FGV).
 */

export const GLOSSARY = {
  Q: {
    symbol: "Q",
    name: "Caudal o gasto volumétrico",
    unit: "m³/s",
    formula: "Q = V · A = (1/n) · A · R^(2/3) · S^(1/2)",
    formulaLatex: "Q = V \\cdot A = \\frac{1}{n}\\,A\\,R^{2/3}\\,S^{1/2}",
    explanation:
      "Volumen de agua que atraviesa una sección transversal del canal por unidad de tiempo. En flujo permanente sin aportes ni extracciones laterales permanece constante a lo largo del tramo."
  },
  y: {
    symbol: "y",
    name: "Tirante de agua",
    unit: "m",
    formula: "y = z_agua − z_solera",
    formulaLatex: "y = z_{\\text{agua}} - z_{\\text{solera}}",
    explanation:
      "Distancia vertical medida desde el punto más bajo de la solera (plantilla) del canal hasta la superficie libre del agua."
  },
  yn: {
    symbol: "yₙ",
    name: "Tirante normal",
    unit: "m",
    formula: "(1/n) · A(yₙ) · R(yₙ)^(2/3) · S₀^(1/2) = Q",
    formulaLatex: "\\frac{1}{n}\\,A(y_n)\\,R(y_n)^{2/3}\\,S_0^{1/2} = Q",
    explanation:
      "Tirante que se establece en flujo uniforme cuando la componente del peso del agua paralela al fondo equilibra exactamente la resistencia por fricción de las paredes y el lecho."
  },
  yc: {
    symbol: "y_c",
    name: "Tirante crítico",
    unit: "m",
    formula: "Q² · T(y_c) / (g · A(y_c)³) = 1  (Fr = 1)",
    formulaLatex: "\\frac{Q^2\\,T(y_c)}{g\\,A(y_c)^3} = 1 \\quad (\\mathrm{Fr} = 1)",
    explanation:
      "Tirante correspondiente al estado de energía específica mínima para un caudal dado. Marca la frontera entre flujo subcrítico ($y > y_c$) y flujo supercrítico ($y < y_c$)."
  },
  b: {
    symbol: "b",
    name: "Ancho de solera o plantilla",
    unit: "m",
    formula: "T = b + (Z₁ + Z₂) · y  (en sección trapezoidal)",
    formulaLatex: "T = b + (Z_1 + Z_2)\\,y \\quad \\text{(en sección trapezoidal)}",
    explanation:
      "Ancho del fondo plano en canales rectangulares o trapezoidales. En canales triangulares $b = 0$."
  },
  Z: {
    symbol: "Z",
    name: "Talud lateral (relación H:V)",
    unit: "adimensional (H:V)",
    formula: "Z = Δx / Δy = cot(θ)",
    formulaLatex: "Z = \\frac{\\Delta x}{\\Delta y} = \\cot(\\theta)",
    explanation:
      "Proyección horizontal por cada unidad de altura vertical de la pared inclinada del canal. Un canal rectangular tiene $Z = 0$; taludes típicos en tierra van de $Z = 1.0$ a $2.0$."
  },
  k: {
    symbol: "k",
    name: "Parámetro de forma parabólica",
    unit: "m^(1/2)",
    formula: "T = k · √y ,  A = (2/3) · k · y^(3/2)",
    formulaLatex: "T = k\\sqrt{y}, \\qquad A = \\frac{2}{3}\\,k\\,y^{3/2}",
    explanation:
      "Constante geométrica que define la abertura de una sección parabólica. A mayor valor de $k$, más ancha y somera resulta la parábola para un mismo tirante."
  },
  D: {
    symbol: "D",
    name: "Diámetro interior del conducto",
    unit: "m",
    formula: "y = (D/2) · (1 − cos(θ/2))",
    formulaLatex: "y = \\frac{D}{2}\\left(1 - \\cos\\frac{\\theta}{2}\\right)",
    explanation:
      "Diámetro interno de una alcantarilla o tubería de sección circular trabajando parcialmente llena como canal abierto ($0 < y < D$)."
  },
  S: {
    symbol: "S / S_f",
    name: "Pendiente de la línea de energía (fricción)",
    unit: "m/m (adimensional)",
    formula: "S_f = (n · Q / (A · R^(2/3)))²",
    formulaLatex: "S_f = \\left(\\frac{n\\,Q}{A\\,R^{2/3}}\\right)^2",
    explanation:
      "Pérdida de carga por unidad de longitud debida a la fricción viscosa y turbulenta. En flujo uniforme coincide numéricamente con la pendiente del fondo ($S_f = S_0$)."
  },
  S0: {
    symbol: "S₀",
    name: "Pendiente longitudinal de fondo",
    unit: "m/m (adimensional)",
    formula: "S₀ = −dz_solera / dx = sin(α₀) ≈ tan(α₀)",
    formulaLatex: "S_0 = -\\frac{dz_{\\text{solera}}}{dx} = \\sin(\\alpha_0) \\approx \\tan(\\alpha_0)",
    explanation:
      "Inclinación del fondo del canal en la dirección del flujo. Positiva cuando desciende aguas abajo (suave, crítica o fuerte), nula si es horizontal y negativa si es adversa."
  },
  Sc: {
    symbol: "S_c",
    name: "Pendiente crítica",
    unit: "m/m (adimensional)",
    formula: "S_c = (n · Q / (A_c · R_c^(2/3)))²",
    formulaLatex: "S_c = \\left(\\frac{n\\,Q}{A_c\\,R_c^{2/3}}\\right)^2",
    explanation:
      "Pendiente longitudinal de fondo que produce flujo uniforme exactamente con el tirante crítico ($y_n = y_c$) para un caudal $Q$ y rugosidad $n$ dados."
  },
  n: {
    symbol: "n",
    name: "Coeficiente de rugosidad de Manning",
    unit: "s/m^(1/3)",
    formula: "V = (1/n) · R^(2/3) · S_f^(1/2)",
    formulaLatex: "V = \\frac{1}{n}\\,R^{2/3}\\,S_f^{1/2}",
    explanation:
      "Parámetro empírico que cuantifica la resistencia al flujo ofrecida por el material del revestimiento, irregularidades del cauce y vegetación (p. ej., 0.013 en concreto liso, 0.025–0.035 en tierra)."
  },
  A: {
    symbol: "A",
    name: "Área hidráulica (sección mojada)",
    unit: "m²",
    formula: "A = (b + Z·y)·y  (trapezoidal simétrica)",
    formulaLatex: "A = (b + Z\\,y)\\,y \\quad \\text{(trapezoidal simétrica)}",
    explanation:
      "Área de la sección transversal ocupada por el agua perpendicularmente a la dirección principal del escurrimiento."
  },
  P: {
    symbol: "P",
    name: "Perímetro mojado",
    unit: "m",
    formula: "P = b + 2·y·√(1 + Z²)  (trapezoidal simétrica)",
    formulaLatex: "P = b + 2\\,y\\sqrt{1 + Z^2} \\quad \\text{(trapezoidal simétrica)}",
    explanation:
      "Longitud de la frontera sólida (fondo y taludes) que está en contacto directo con el agua en una sección transversal; excluye la superficie libre."
  },
  R: {
    symbol: "R",
    name: "Radio hidráulico",
    unit: "m",
    formula: "R = A / P",
    formulaLatex: "R = \\frac{A}{P}",
    explanation:
      "Relación entre el área mojada y el perímetro mojado. Mide la eficiencia geométrica de la sección para conducir agua con menor fricción relativa."
  },
  T: {
    symbol: "T",
    name: "Ancho superficial (espejo de agua)",
    unit: "m",
    formula: "T = dA / dy",
    formulaLatex: "T = \\frac{dA}{dy}",
    explanation:
      "Ancho de la superficie libre del agua en contacto con la atmósfera. Interviene directamente en la condición de flujo crítico y la celeridad de ondas gravitacionales."
  },
  Dh: {
    symbol: "D_h",
    name: "Tirante hidráulico o profundidad media",
    unit: "m",
    formula: "D_h = A / T",
    formulaLatex: "D_h = \\frac{A}{T}",
    explanation:
      "Profundidad equivalente de una sección rectangular de igual área y mismo espejo de agua. Se usa directamente en el cálculo del número de Froude."
  },
  V: {
    symbol: "V",
    name: "Velocidad media del flujo",
    unit: "m/s",
    formula: "V = Q / A",
    formulaLatex: "V = \\frac{Q}{A}",
    explanation:
      "Velocidad promedio en la sección transversal. Debe verificarse contra velocidades mínimas (evitar sedimentación) y máximas permisibles (evitar erosión del revestimiento)."
  },
  F: {
    symbol: "Fr",
    name: "Número de Froude",
    unit: "adimensional",
    formula: "Fr = V / √(g · D_h) = Q / √(g · A³ / T)",
    formulaLatex: "\\mathrm{Fr} = \\frac{V}{\\sqrt{g\\,D_h}} = \\frac{Q}{\\sqrt{g\\,A^3 / T}}",
    explanation:
      "Cociente entre fuerzas de inercia y fuerzas gravitacionales (relación entre la velocidad media y la celeridad de una onda pequeña). $\\mathrm{Fr} < 1$ indica flujo subcrítico, $\\mathrm{Fr} = 1$ crítico y $\\mathrm{Fr} > 1$ supercrítico."
  },
  E: {
    symbol: "E",
    name: "Energía específica",
    unit: "m",
    formula: "E = y + α · V² / (2·g) = y + α · Q² / (2·g·A²)",
    formulaLatex: "E = y + \\alpha\\,\\frac{V^2}{2g} = y + \\alpha\\,\\frac{Q^2}{2g\\,A^2}",
    explanation:
      "Energía mecánica total por unidad de peso medida respecto al fondo del canal. Suma la carga de presión hidrostática ($y$) y la carga de velocidad ($V^2/(2g)$)."
  },
  Emin: {
    symbol: "E_mín",
    name: "Energía específica mínima",
    unit: "m",
    formula: "E_mín = y_c + V_c² / (2·g) = (3/2)·y_c (en rectangular)",
    formulaLatex: "E_{\\text{mín}} = y_c + \\frac{V_c^2}{2g} = \\frac{3}{2}\\,y_c \\quad \\text{(en rectangular)}",
    explanation:
      "Menor energía específica posible para transportar un caudal $Q$ en una sección dada. Se alcanza únicamente en el tirante crítico $y_c$."
  },
  M: {
    symbol: "M",
    name: "Fuerza específica (función momentum)",
    unit: "m³",
    formula: "M = A · z̄ + Q² / (g · A)",
    formulaLatex: "M = A\\,\\bar{z} + \\frac{Q^2}{g\\,A}",
    explanation:
      "Suma de la fuerza de presión hidrostática y el flujo de cantidad de movimiento divididos por el peso específico del agua. Se conserva a través de un resalto hidráulico ideal ($M_1 = M_2$)."
  },
  hj: {
    symbol: "h_j",
    name: "Altura del resalto hidráulico",
    unit: "m",
    formula: "h_j = y₂ − y₁",
    formulaLatex: "h_j = y_2 - y_1",
    explanation:
      "Diferencia entre el tirante conjugado subcrítico aguas abajo ($y_2$) y el tirante conjugado supercrítico aguas arriba ($y_1$) de un resalto hidráulico."
  },
  Lj: {
    symbol: "L_j",
    name: "Longitud del resalto hidráulico",
    unit: "m",
    formula: "L_j ≈ 6.1 · y₂  (USBR para Fr₁ entre 4.5 y 13)",
    formulaLatex: "L_j \\approx 6.1\\,y_2 \\quad \\text{(USBR para } \\mathrm{Fr}_1 \\in [4.5, 13]\\text{)}",
    explanation:
      "Distancia longitudinal desde el pie frontal del resalto hasta la sección donde la superficie libre y el perfil de velocidades recuperan estabilidad; define la longitud del cuenco amortiguador."
  },
  Cc: {
    symbol: "C_c",
    name: "Coeficiente de contracción",
    unit: "adimensional",
    formula: "C_c = A_vena / A_abertura",
    formulaLatex: "C_c = \\frac{A_{\\text{vena}}}{A_{\\text{abertura}}}",
    explanation:
      "Relación entre el área de la vena contracta del chorro y el área geométrica del orificio o abertura bajo compuerta debido a la convergencia de las líneas de corriente."
  },
  Cv: {
    symbol: "C_v",
    name: "Coeficiente de velocidad",
    unit: "adimensional",
    formula: "C_v = V_real / √(2·g·H)",
    formulaLatex: "C_v = \\frac{V_{\\text{real}}}{\\sqrt{2gH}}",
    explanation:
      "Relación entre la velocidad real en la vena contracta y la velocidad teórica de Torricelli; refleja las pérdidas locales por fricción en la boquilla o labio de la estructura."
  },
  Cd: {
    symbol: "C_d",
    name: "Coeficiente de descarga",
    unit: "adimensional",
    formula: "C_d = C_c · C_v",
    formulaLatex: "C_d = C_c \\cdot C_v",
    explanation:
      "Factor global que relaciona el caudal real con el caudal teórico en orificios, compuertas y vertederos, integrando los efectos de contracción del chorro y pérdida de carga."
  },
  N_bakh: {
    symbol: "N",
    name: "Primer exponente hidráulico (Bakhmeteff)",
    unit: "adimensional",
    formula: "K² ∝ y^N  ⇒  N = (2·y/A)·(5·T/3 − (2/3)·R·dP/dy)",
    formulaLatex: "K^2 \\propto y^N \\implies N = \\frac{2y}{A}\\left(\\frac{5}{3}\\,T - \\frac{2}{3}\\,R\\,\\frac{dP}{dy}\\right)",
    explanation:
      "Exponente hidráulico que aproxima la variación de la conductividad $K$ con el tirante $y$ mediante una ley potencial. Permite integrar analíticamente las curvas de flujo gradualmente variado."
  },
  M_bakh: {
    symbol: "M_B",
    name: "Segundo exponente hidráulico (Bakhmeteff)",
    unit: "adimensional",
    formula: "Z² ∝ y^M  ⇒  M = (y/A)·(3·T − (A/T)·dT/dy)",
    formulaLatex: "Z^2 \\propto y^M \\implies M = \\frac{y}{A}\\left(3\\,T - \\frac{A}{T}\\,\\frac{dT}{dy}\\right)",
    explanation:
      "Exponente hidráulico que describe la variación del factor de sección crítico $Z = A\\sqrt{A/T}$ con el tirante $y$. Se emplea junto con $N$ en la ecuación de Bakhmeteff."
  },
  K: {
    symbol: "K",
    name: "Conductividad hidráulica de la sección",
    unit: "m³/s",
    formula: "K = (1/n) · A · R^(2/3) = Q / √S_f",
    formulaLatex: "K = \\frac{1}{n}\\,A\\,R^{2/3} = \\frac{Q}{\\sqrt{S_f}}",
    explanation:
      "Capacidad de transporte de una sección para una pendiente unitaria de fricción. En secciones naturales compuestas, la conductividad total es la suma de las conductividades de cada dovela ($K = \\sum K_i$). Nota: en transiciones y pérdidas locales también se denota $K$ al coeficiente adimensional de pérdida local."
  },
  WSE: {
    symbol: "WSE",
    name: "Elevación de la superficie del agua",
    unit: "m (m s.n.m.)",
    formula: "WSE = z_fondo + y",
    formulaLatex: "\\mathrm{WSE} = z_{\\text{fondo}} + y",
    explanation:
      "Cota absoluta de la lámina libre del agua referida a un plano horizontal de comparación (datum). En cauces naturales es la variable primaria de nivel hidráulico."
  },
  qLat: {
    symbol: "q_lat",
    name: "Caudal unitario lateral",
    unit: "m²/s (m³/s por m)",
    formula: "q_lat = −dQ / dx = (2/3) · C_d · √(2g) · (y − w)^(3/2)",
    formulaLatex: "q_{\\text{lat}} = -\\frac{dQ}{dx} = \\frac{2}{3}\\,C_d\\sqrt{2g}\\,(y - w)^{3/2}",
    explanation:
      "Caudal evacuado o incorporado por unidad de longitud a lo largo de un vertedero lateral o canal colector en flujo espacialmente variado."
  },
  alpha: {
    symbol: "α",
    name: "Coeficiente de Coriolis (o ángulo de transición)",
    unit: "adimensional (o °)",
    formula: "α = (∫ v³ dA) / (V³ · A) ≥ 1.0",
    formulaLatex: "\\alpha = \\frac{\\int_A v^3\\,dA}{V^3\\,A} \\ge 1.0",
    explanation:
      "Factor de corrección de energía cinética que considera la distribución no uniforme de velocidades en la sección transversal ($\\approx 1.0$ en canales prismáticos regulares, $> 1.05$ en cauces compuestos). En transiciones alabeadas, $\\alpha$ también designa el ángulo de desviación lateral del espejo de agua."
  },
  freeboard: {
    symbol: "BL",
    name: "Bordo libre",
    unit: "m",
    formula: "BL = √(C · y)  (criterio USBR, C ≈ 0.45 a 0.76 m)",
    formulaLatex: "\\mathrm{BL} = \\sqrt{C\\,y} \\quad \\text{(criterio USBR, } C \\approx 0.45 \\text{ a } 0.76\\text{ m)}",
    explanation:
      "Altura vertical adicional de las paredes o bordos por encima del tirante de diseño para contener oleaje, aireación, errores constructivos, sedimentación o crecientes extraordinarias."
  }
};

export const THEORY_DB = {
  uniform_prismatic: {
    title: "Flujo Uniforme en Secciones Prismáticas (Manning)",
    intuition:
      "Imagina una lámina de agua bajando por un canal recto de pendiente y forma constantes. Al principio acelera por gravedad, pero conforme aumenta su velocidad crece la fricción contra el fondo y las paredes. Cuando ambas fuerzas se igualan exactamente, el tirante deja de cambiar en el espacio y se alcanza el equilibrio dinámico conocido como flujo uniforme ($y = y_n$).",
    assumptions: [
      "Canal prismático: forma transversal, dimensiones, rugosidad $n$ y pendiente $S_0$ constantes en todo el tramo.",
      "Flujo permanente y uniforme: la profundidad $y_n$, el área $A$ y la velocidad media $V$ no varían con el tiempo ni con la distancia $x$.",
      "Línea de energía, superficie libre y fondo del canal son estrictamente paralelos ($S_f = S_w = S_0$).",
      "Distribución hidrostática de presiones en la vertical (pendiente pequeña, sin curvatura marcada de líneas de corriente)."
    ],
    equations: [
      {
        title: "Ecuación de Manning",
        latex: "Q = \\frac{1}{n}\\,A\\,R^{2/3}\\,S_0^{1/2}, \\qquad V = \\frac{1}{n}\\,R^{2/3}\\,S_0^{1/2}",
        legend: "Donde $Q$ es el caudal (m³/s), $V$ la velocidad media (m/s), $n$ el coeficiente de rugosidad de Manning ($\\text{s}/\\text{m}^{1/3}$), $A$ el área mojada (m²), $R = A/P$ el radio hidráulico (m) y $S_0$ la pendiente de fondo (m/m)."
      },
      {
        title: "Radio hidráulico y número de Froude",
        latex: "R = \\frac{A}{P}, \\qquad D_h = \\frac{A}{T}, \\qquad \\mathrm{Fr} = \\frac{V}{\\sqrt{g\\,D_h}} = \\frac{Q}{\\sqrt{g\\,A^3 / T}}",
        legend: "Donde $P$ es el perímetro mojado (m), $T$ el espejo de agua (m), $D_h$ el tirante hidráulico (m), $g$ la aceleración gravitacional (m/s²) y $\\mathrm{Fr}$ el número de Froude."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 5–6); Máximo Villón Béjar, Hidráulica de Canales (Cap. 2).",
    challenge: {
      question:
        "Si duplicas la pendiente de fondo $S_0$ manteniendo constante la sección, la rugosidad $n$ y el tirante $y_n$, ¿en qué porcentaje aumenta la capacidad de conducción $Q$ del canal?",
      hint: "Observa el exponente que afecta a $S_0$ en la ecuación de Manning.",
      answer:
        "Como $Q$ es proporcional a $S_0^{1/2}$, duplicar $S_0$ multiplica el caudal por $\\sqrt{2} \\approx 1.4142$, es decir, la capacidad aumenta en un 41.4% (no al doble)."
    }
  },

  uniform_natural: {
    title: "Flujo Uniforme en Secciones Naturales (Cauces Irregulares)",
    intuition:
      "Un río o quebrada natural rara vez tiene un único material o una forma simple: su cauce principal suele ser profundo y liso (arena o grava), mientras sus llanuras de inundación son someras y con vegetación densa. Si promediáramos toda la sección como un solo bloque se distorsionaría el radio hidráulico; por eso se subdivide el cauce en dovelas verticales o se calcula una rugosidad equivalente ponderada.",
    assumptions: [
      "La pendiente de fricción $S_f$ es la misma en todas las subsecciones (dovelas) de la sección transversal.",
      "En el método de suma de conductividades ($K = \\sum K_i$), las interfaces verticales imaginarias entre dovelas no aportan esfuerzo cortante al perímetro mojado.",
      "En el método de Horton–Einstein, todas las subsecciones tienen la misma velocidad media igual a la velocidad global del cauce.",
      "El perfil topográfico $(x_i, z_i)$ se asume rígido (sin socavación ni transporte de fondo instantáneo)."
    ],
    equations: [
      {
        title: "Suma de conductividades por dovelas",
        latex: "Q = \\sqrt{S_0}\\,\\sum_{i=1}^{m} K_i = \\sqrt{S_0}\\,\\sum_{i=1}^{m} \\frac{1}{n_i}\\,A_i\\,R_i^{2/3}",
        legend: "Donde $K_i = (1/n_i)\\,A_i\\,R_i^{2/3}$ es la conductividad de la dovela $i$ (m³/s), $A_i$, $R_i$ y $n_i$ son el área mojada, el radio hidráulico y la rugosidad de cada sub-tramo, y $S_0$ la pendiente longitudinal."
      },
      {
        title: "Rugosidad compuesta de Horton–Einstein",
        latex: "n_{\\text{eq}} = \\left(\\frac{\\sum_{i=1}^{m} P_i\\,n_i^{3/2}}{\\sum_{i=1}^{m} P_i}\\right)^{2/3}",
        legend: "Donde $n_{\\text{eq}}$ es la rugosidad equivalente ponderada de la sección completa y $P_i$ el perímetro mojado de cada subsección con rugosidad $n_i$."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 6, Rugosidad compuesta); Gilberto Sotelo Ávila, Hidráulica General Vol. 1.",
    challenge: {
      question:
        "Cuando un río desborda repentinamente hacia planicies de inundación muy anchas y someras, ¿por qué puede disminuir ligeramente la velocidad media global aunque aumente la cota $\\mathrm{WSE}$?",
      hint: "Piensa en qué ocurre con el perímetro mojado $P$ total en relación con el incremento inicial de área $A$.",
      answer:
        "Al invadir las planicies planas, el perímetro mojado $P$ crece bruscamente mientras el área $A$ crece poco al principio, reduciendo el radio hidráulico global $R = A/P$; además, el $n$ de la vegetación en márgenes suele ser mayor."
    }
  },

  critical: {
    title: "Flujo Crítico y Curva de Energía Específica",
    intuition:
      "Para transportar un caudal $Q$ existen casi siempre dos formas posibles con la misma energía específica $E$: un flujo profundo y lento (subcrítico, alta energía potencial) o uno somero y veloz (supercrítico, alta energía cinética). A medida que reducimos la energía disponible, ambos tirantes alternos se acercan hasta fundirse en un único punto límite: el tirante crítico $y_c$, donde la velocidad iguala exactamente la celeridad de las ondas superficiales ($\\mathrm{Fr} = 1$).",
    assumptions: [
      "Distribución hidrostática de presiones y flujo unidimensional con coeficiente de Coriolis $\\alpha$ conocido (usualmente $\\alpha = 1.0$).",
      "Caudal $Q$ constante a lo largo de la sección analizada.",
      "El fondo del canal sirve como plano de referencia local para medir la energía específica $E$."
    ],
    equations: [
      {
        title: "Energía específica",
        latex: "E = y + \\alpha\\,\\frac{V^2}{2g} = y + \\alpha\\,\\frac{Q^2}{2g\\,A^2}",
        legend: "Donde $E$ es la energía específica (m), $y$ el tirante (m), $\\alpha$ el coeficiente de Coriolis, $g$ la aceleración gravitacional (m/s²), $Q$ el caudal (m³/s) y $A$ el área mojada (m²)."
      },
      {
        title: "Condición de flujo crítico (energía mínima)",
        latex: "\\frac{dE}{dy} = 1 - \\frac{\\alpha\\,Q^2\\,T}{g\\,A^3} = 1 - \\mathrm{Fr}^2 = 0 \\implies \\frac{\\alpha\\,Q^2\\,T_c}{g\\,A_c^3} = 1",
        legend: "Donde $T$ es el espejo de agua (m) y $\\mathrm{Fr}$ el número de Froude. En el mínimo $E_{\\text{mín}}$ se cumple $\\mathrm{Fr} = 1$ y $y = y_c$."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 3–4); Máximo Villón Béjar, Hidráulica de Canales (Cap. 3).",
    challenge: {
      question:
        "En un flujo subcrítico ($y > y_c$) que atraviesa un escalón ascendente suave en el fondo $\\Delta z > 0$ sin pérdidas, ¿el nivel del agua desciende o sube sobre el escalón?",
      hint: "Al subir el fondo $\\Delta z$, la energía específica disponible disminuye: $E_2 = E_1 - \\Delta z$. Ubícate en la rama superior de la curva $E(y)$.",
      answer:
        "El tirante $y$ disminuye (la superficie del agua desciende ligeramente) porque en la rama subcrítica $dE/dy > 0$: al reducirse $E$, también debe reducirse $y$, acelerándose el flujo."
    }
  },

  optimal: {
    title: "Diseño de Secciones Hidráulicas Óptimas",
    intuition:
      "Para revestir un canal cuesta dinero tanto la excavación (área $A$) como el revestimiento de concreto (perímetro mojado $P$). La Sección de Máxima Eficiencia Hidráulica (SMEH) minimiza el perímetro mojado $P$ para un área $A$ fija (lo que maximiza el radio hidráulico $R = A/P$ y el caudal). Si el canal no está revestido y preocupa perder agua al subsuelo, la Sección de Mínima Infiltración (SMI) balancea área y carga hidráulica para reducir pérdidas.",
    assumptions: [
      "Flujo uniforme gobernado por la fórmula de Manning con rugosidad $n$ y pendiente $S_0$ fijas.",
      "El talud lateral $Z$ está fijado previamente por la estabilidad geotécnica del terreno o talud constructivo.",
      "En canales reales se verifica además el bordo libre (USBR) y se evita diseñar demasiado cerca del régimen crítico ($0.85 < \\mathrm{Fr} < 1.15$)."
    ],
    equations: [
      {
        title: "Sección de Máxima Eficiencia Hidráulica (SMEH)",
        latex: "\\left(\\frac{b}{y}\\right)_{\\text{SMEH}} = 2\\left(\\sqrt{1 + Z^2} - Z\\right), \\qquad R_{\\text{SMEH}} = \\frac{y}{2}",
        legend: "Donde $b$ es el ancho de solera (m), $y$ el tirante normal óptimo (m), $Z$ el talud lateral (H:V) y $R$ el radio hidráulico (m). En sección circular, el caudal máximo ocurre a $y/D = 0.9382$ y la velocidad máxima a $y/D = 0.8128$."
      },
      {
        title: "Sección de Mínima Infiltración (SMI) y criterio de Villón",
        latex: "\\left(\\frac{b}{y}\\right)_{\\text{SMI}} = 4\\left(\\sqrt{1 + Z^2} - Z\\right), \\qquad \\left(\\frac{b}{y}\\right)_{\\text{Villón}} = 3\\left(\\sqrt{1 + Z^2} - Z\\right)",
        legend: "Relaciones $b/y$ para canales sin revestir: SMI minimiza la pérdida por infiltración hacia el subsuelo y el criterio de Villón adopta el promedio entre SMEH y SMI."
      }
    ],
    references:
      "Máximo Villón Béjar, Hidráulica de Canales (Cap. 4); Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 7).",
    challenge: {
      question:
        "¿Por qué una tubería circular trabajando como canal alcanza su caudal máximo en $y/D \\approx 0.9382$ y no cuando está 100% llena ($y/D = 1.0$)?",
      hint: "Compara cuánto crece el área $A$ versus cuánto crece el perímetro mojado $P$ cerca de la coronilla superior del círculo.",
      answer:
        "Al pasar de $y/D = 0.9382$ a $1.0$, el área mojada casi no aumenta mientras que el techo del conducto añade repentinamente perímetro mojado $P$, haciendo caer el radio hidráulico $R = A/P$ y reduciendo el caudal."
    }
  },

  jump: {
    title: "Resalto Hidráulico y Tirantes Conjugados",
    intuition:
      "Cuando un flujo rápido y poco profundo (supercrítico, $\\mathrm{Fr}_1 > 1$) choca contra una condición aguas abajo que exige un flujo lento y profundo (subcrítico, $\\mathrm{Fr}_2 < 1$), no puede transicionar suavemente: rompe en un torbellino turbulento altamente disipativo llamado resalto hidráulico. En él se pierde mucha energía mecánica en forma de calor y turbulencia, pero la cantidad de movimiento (fuerza específica $M$) se conserva.",
    assumptions: [
      "Canal horizontal o de pendiente suave (peso del agua en la dirección del flujo despreciable frente a presiones y momentum).",
      "Longitud del volumen de control suficientemente corta para despreciar la fricción en las paredes frente a la turbulencia interna del resalto.",
      "Distribución hidrostática de presiones en las secciones de entrada (1) y salida (2) del resalto."
    ],
    equations: [
      {
        title: "Conservación de la fuerza específica (momentum)",
        latex: "M_1 = A_1\\,\\bar{z}_1 + \\frac{Q^2}{g\\,A_1} = A_2\\,\\bar{z}_2 + \\frac{Q^2}{g\\,A_2} = M_2",
        legend: "Donde $M$ es la fuerza específica (m³), $A_1$ y $A_2$ las áreas mojadas, $\\bar{z}_1$ y $\\bar{z}_2$ las profundidades de los centroides respecto a la superficie libre (m), y $Q$ el caudal (m³/s)."
      },
      {
        title: "Ecuación de Belanger (sección rectangular)",
        latex: "\\frac{y_2}{y_1} = \\frac{1}{2}\\left(\\sqrt{1 + 8\\,\\mathrm{Fr}_1^2} - 1\\right), \\qquad \\Delta E = E_1 - E_2 = \\frac{(y_2 - y_1)^3}{4\\,y_1\\,y_2}",
        legend: "Donde $y_1$ y $y_2$ son los tirantes conjugados supercrítico y subcrítico (m), $\\mathrm{Fr}_1 > 1$ el número de Froude aguas arriba y $\\Delta E$ la pérdida de energía en el resalto (m)."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 15); USBR Engineering Monograph No. 25; Máximo Villón Béjar, Hidráulica de Canales (Cap. 5).",
    challenge: {
      question:
        "¿Por qué en ingeniería hidráulica se busca que un resalto al pie de un vertedor ocurra con $\\mathrm{Fr}_1$ entre $4.5$ y $9.0$ (resalto estable) en lugar de $\\mathrm{Fr}_1 \\approx 3.0$ (resalto oscilante)?",
      hint: "Piensa en la estabilidad de las ondas que viajan aguas abajo y en la eficiencia de disipación.",
      answer:
        "Un resalto oscilante ($2.5 < \\mathrm{Fr}_1 < 4.5$) genera un chorro pulsante que viaja del fondo a la superficie produciendo olas persistentes capaces de erosionar los márgenes aguas abajo; el resalto estable ($4.5$–$9.0$) confina el rodillo, disipa entre 45% y 70% de la energía y es poco sensible a variaciones del nivel de cola."
    }
  },

  backwater_0: {
    title: "FGV: Método Directo por Tramos (Direct Step)",
    intuition:
      "En canales prismáticos es mucho más sencillo elegir los valores de tirante $y$ que queremos recorrer y despejar directamente qué distancia $\\Delta x$ necesita el canal para ganar o perder esa diferencia de energía específica $\\Delta E$. Al no requerir iteraciones numéricas para hallar el tirante en cada paso, es el método clásico más rápido y transparente para canales regulares.",
    assumptions: [
      "Canal estrictamente prismático (sección transversal, pendiente $S_0$ y rugosidad $n$ constantes en el tramo).",
      "Flujo permanente y gradualmente variado (curvatura de líneas de corriente despreciable, presión hidrostática).",
      "La pendiente promedio de fricción $\\bar{S}_f$ entre dos secciones cercanas aproxima adecuadamente la pérdida de energía en $\\Delta x$."
    ],
    equations: [
      {
        title: "Paso directo por incrementos de tirante",
        latex: "\\Delta x = \\frac{E_2 - E_1}{S_0 - \\bar{S}_f}, \\qquad \\bar{S}_f = \\frac{S_{f1} + S_{f2}}{2}",
        legend: "Donde $\\Delta x$ es la longitud del tramo (m), $E_1$ y $E_2$ las energías específicas en los extremos (m), $S_0$ la pendiente de fondo (m/m) y $S_{f1}$, $S_{f2}$ las pendientes de fricción de Manning en ambos extremos."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 10); Máximo Villón Béjar, Hidráulica de Canales (Cap. 6).",
    challenge: {
      question:
        "En una curva M1 (subcrítica), ¿en qué dirección debe integrarse el cálculo paso a paso para que los errores no se amplifiquen: hacia aguas arriba o hacia aguas abajo?",
      hint: "En flujo subcrítico ($\\mathrm{Fr} < 1$), las perturbaciones viajan hacia aguas arriba desde la sección de control.",
      answer:
        "Debe integrarse desde la sección de control aguas abajo hacia aguas arriba; si un flujo es supercrítico ($\\mathrm{Fr} > 1$), la integración debe avanzar desde aguas arriba hacia aguas abajo."
    }
  },

  backwater_1: {
    title: "FGV: Método de Tramos Fijos (Estándar Paso a Paso)",
    intuition:
      "Cuando necesitamos conocer exactamente el tirante en abscisas predefinidas (por ejemplo, frente a un puente, una obra de toma o cada 25 metros de un canal), fijamos $\\Delta x$ y resolvemos la ecuación de balance de energía iterativamente hasta hallar el tirante incógnita $y_2$ en la estación siguiente.",
    assumptions: [
      "Flujo gradualmente variado permanente, unidimensional, con pérdidas de fricción evaluadas por Manning.",
      "El incremento de distancia $\\Delta x$ es suficientemente pequeño para representar la disipación con la media de pendientes $\\bar{S}_f$.",
      "El tirante incógnita permanece dentro de la misma rama de régimen (subcrítica o supercrítica) en el paso."
    ],
    equations: [
      {
        title: "Balance de energía entre abscisas fijas",
        latex: "z_1 + y_1 + \\alpha\\,\\frac{V_1^2}{2g} = z_2 + y_2 + \\alpha\\,\\frac{V_2^2}{2g} + \\bar{S}_f\\,\\Delta x",
        legend: "Donde $z_1$ y $z_2$ son las cotas de solera ($z_1 - z_2 = S_0\\,\\Delta x$), $y_1$ y $y_2$ los tirantes (m), $V_1$ y $V_2$ las velocidades medias (m/s), $\\Delta x$ la longitud fija del paso (m) y $\\bar{S}_f$ la pendiente media de fricción."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 10, Método Estándar por Etapas); HEC-RAS Hydraulic Reference Manual.",
    challenge: {
      question:
        "Si en un paso $\\Delta x$ la energía requerida en la nueva sección resulta menor que $E_{\\text{mín}}$, ¿qué fenómeno físico indica la ecuación?",
      hint: "Recuerda qué representa $E_{\\text{mín}}$ en la curva de energía específica.",
      answer:
        "Indica que el perfil cruzó la condición crítica ($y_c$): en flujo supercrítico suele anunciar la formación de un resalto hidráulico antes de esa abscisa, y en subcrítico un ahogamiento o cambio de régimen."
    }
  },

  backwater_2: {
    title: "FGV: Integración Numérica Directa (Simpson)",
    intuition:
      "En lugar de reemplazar tramos finitos por diferencias de energía, podemos integrar directamente la ecuación diferencial del flujo gradualmente variado $dx/dy = (1 - \\mathrm{Fr}^2) / (S_0 - S_f)$ usando cuadratura de Simpson compuesta de alta precisión. Así se obtiene la distancia exacta sin discretizar abruptamente las pendientes de fricción.",
    assumptions: [
      "Canal prismático y flujo permanente gradualmente variado sin singularidades dentro del intervalo $[y_1, y_2]$.",
      "El integrando $dx/dy$ es continuo y acotado (el intervalo no atraviesa $y = y_c$ donde $1 - \\mathrm{Fr}^2 = 0$ ni $y = y_n$ donde $S_0 = S_f$).",
      "Subdivisión en un número par de subintervalos para aplicar la regla compuesta de Simpson 1/3."
    ],
    equations: [
      {
        title: "Integral de la ecuación diferencial del FGV",
        latex: "x(y_2) - x(y_1) = \\int_{y_1}^{y_2} \\frac{1 - \\mathrm{Fr}^2(y)}{S_0 - S_f(y)}\\,dy",
        legend: "Donde $x(y)$ es la abscisa longitudinal (m), $\\mathrm{Fr}(y)$ el número de Froude en función del tirante $y$, $S_0$ la pendiente de fondo y $S_f(y)$ la pendiente de fricción de Manning evaluada mediante cuadratura compuesta de Simpson 1/3."
      }
    ],
    references:
      "Gilberto Sotelo Ávila, Hidráulica General Vol. 1; Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 10).",
    challenge: {
      question:
        "¿Por qué la integral diverge a infinito si intentas integrar hasta $y = y_n$ exacto?",
      hint: "Examina el denominador $(S_0 - S_f)$ cuando $y$ se aproxima a $y_n$.",
      answer:
        "Porque el tirante normal $y_n$ es una asíntota horizontal matemática del perfil FGV: en $y = y_n$ se cumple $S_f = S_0$, el denominador se anula y $dy/dx \\to 0$ ($dx/dy \\to \\infty$)."
    }
  },

  backwater_3: {
    title: "FGV: Método Analítico de Bresse",
    intuition:
      "Mucho antes de las computadoras, Bresse resolvió en 1860 la ecuación diferencial del perfil superficial de forma cerrada y exacta para un caso idealizado: un canal rectangular muy ancho con coeficiente de Chézy constante. Su célebre función $\\Phi(u)$ sigue siendo una referencia clásica para estimar rápidamente la longitud de remansos en ríos anchos.",
    assumptions: [
      "Canal rectangular muy ancho: ancho $b \\gg y$ de modo que el radio hidráulico se aproxima al tirante ($R \\approx y$).",
      "Coeficiente de resistencia de Chézy $C$ constante en todo el perfil (en lugar de Manning con exponente variable en $R$).",
      "Pendiente de fondo positiva ($S_0 > 0$) para definir el tirante normal de referencia $u = y / y_n$."
    ],
    equations: [
      {
        title: "Fórmula analítica de Bresse",
        latex: "\\Delta x = \\frac{y_n}{S_0}\\left[(u_2 - u_1) - \\left(1 - \\frac{C^2\\,S_0}{g}\\right)\\Big(\\Phi(u_2) - \\Phi(u_1)\\Big)\\right], \\qquad u = \\frac{y}{y_n}",
        legend: "Donde $u = y / y_n$ es el tirante adimensional, $y_n$ el tirante normal (m), $S_0$ la pendiente de fondo y $C$ el coeficiente de resistencia de Chézy ($\\text{m}^{1/2}/\\text{s}$)."
      },
      {
        title: "Función de remanso de Bresse",
        latex: "\\Phi(u) = \\frac{1}{6}\\ln\\left(\\frac{u^2 + u + 1}{(u - 1)^2}\\right) - \\frac{1}{\\sqrt{3}}\\arctan\\left(\\frac{\\sqrt{3}}{2u + 1}\\right)",
        legend: "Solución analítica cerrada para un canal rectangular muy ancho con coeficiente de Chézy constante."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 10, Método de Bresse); Máximo Villón Béjar, Hidráulica de Canales (Cap. 6).",
    challenge: {
      question:
        "¿Qué ocurre con la precisión del método de Bresse cuando se aplica a un canal rectangular estrecho ($b \\approx y$) o a una sección trapezoidal?",
      hint: "Verifica la hipótesis sobre el radio hidráulico $R$ frente al tirante $y$.",
      answer:
        "Pierde exactitud porque en canales estrechos o trapezoidales el radio hidráulico $R$ ya no es igual a $y$ ni el exponente de Chézy (equivalente a $N = 3$) coincide con el de Manning real ($N \\approx 3.33$ a $5$)."
    }
  },

  backwater_4: {
    title: "FGV: Método de Bakhmeteff (Exponentes Hidráulicos)",
    intuition:
      "Bakhmeteff generalizó la idea de Bresse a cualquier sección prismática (trapezoidal, circular, parabólica o triangular) aproximando cómo varían la conductividad $K$ y la criticidad con el tirante mediante leyes potenciales de exponentes $N$ y $M$. Así transforma cualquier canal prismático en la función universal de flujo variado $F(u, N)$.",
    assumptions: [
      "Canal prismático con pendiente de fondo $S_0 > 0$ (o adaptación apropiada para el cálculo de los exponentes $N$ y $M$).",
      "En el rango de tirantes $[y_1, y_2]$, los exponentes hidráulicos $N$ y $M$ de Bakhmeteff permanecen aproximadamente constantes (se evalúan en el tirante promedio).",
      "Fricción gobernada por la ecuación de Manning."
    ],
    equations: [
      {
        title: "Integración directa de Bakhmeteff",
        latex: "\\Delta x = \\frac{y_n}{S_0}\\left[(u_2 - u_1) - \\Big(F(u_2, N) - F(u_1, N)\\Big) + J\\Big(F(v_2, J) - F(v_1, J)\\Big)\\right]",
        legend: "Donde $u = y / y_n$ es el tirante adimensional, $v = u^{N/J}$, $N$ y $M$ son el primer y segundo exponentes hidráulicos de Bakhmeteff, $y_n$ el tirante normal (m) y $S_0$ la pendiente de fondo."
      },
      {
        title: "Función universal de flujo variado y parámetro J",
        latex: "F(u, N) = \\int_{0}^{u} \\frac{d\\xi}{1 - \\xi^N}, \\qquad J = \\frac{N}{N - M + 1}",
        legend: "Donde $F(u, N)$ es la función de flujo variado de Bakhmeteff y $J$ es el exponente combinado de la integral de energía cinética."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 10, Método de la Integración Directa / Bakhmeteff); Máximo Villón Béjar, Hidráulica de Canales (Cap. 6).",
    challenge: {
      question:
        "¿Qué valor toma aproximadamente el primer exponente hidráulico $N$ de Bakhmeteff en un canal rectangular muy ancho usando Manning, y por qué es distinto al de Bresse?",
      hint: "En Manning $K = (1/n)\\,b\\,y\\,y^{2/3} = (1/n)\\,b\\,y^{5/3}$, y $K^2$ varía como $y^N$.",
      answer:
        "Como $K \\propto y^{5/3}$, entonces $K^2 \\propto y^{10/3}$, por lo que $N = 10/3 \\approx 3.333$ en Manning; Bresse usa Chézy constante ($K \\propto y^{3/2}$), lo que equivale a $N = 3.0$."
    }
  },

  str_orifice: {
    title: "Descarga a Través de Orificios (Libre y Sumergida)",
    intuition:
      "Un orificio es una abertura de borde definido en una pared o placa bajo la superficie libre. La carga piezométrica $H$ sobre su centro de gravedad se transforma en energía cinética (ley de Torricelli), pero las líneas de corriente convergen al cruzar la abertura formando una vena contracta ($C_c$) y pierden algo de velocidad por fricción ($C_v$). Si el nivel de agua aguas abajo cubre el orificio, la descarga pasa de libre a sumergida y manda la diferencia de niveles $\\Delta H$.",
    assumptions: [
      "Carga $H$ medida desde la superficie libre aguas arriba hasta el centroide del orificio (orificio pequeño: $H$ suficientemente grande frente a la altura de la abertura).",
      "Superficie libre aguas arriba de área grande respecto al orificio (velocidad de aproximación $V_0$ despreciable o incluida en la carga total $H$).",
      "En descarga libre el chorro sale a presión atmosférica; en descarga sumergida la presión en la vena contracta es hidrostática respecto al nivel aguas abajo."
    ],
    equations: [
      {
        title: "Ecuación general de descarga en orificios",
        latex: "Q = C_d\\,A\\,\\sqrt{2gH}, \\qquad C_d = C_c \\cdot C_v",
        legend: "Donde $Q$ es el caudal descargado (m³/s), $C_d$ el coeficiente de descarga ($\\approx 0.60$–$0.62$ en pared delgada), $C_c$ el coeficiente de contracción, $C_v$ el coeficiente de velocidad, $A$ el área geométrica del orificio (m²) y $H$ la carga neta (m)."
      },
      {
        title: "Carga efectiva en descarga sumergida",
        latex: "H = H_1 - H_2 \\quad \\text{(diferencia entre niveles libres)}",
        legend: "En descarga libre $H$ se mide respecto al centroide del orificio; en descarga sumergida manda la diferencia piezométrica $\\Delta H = H_1 - H_2$ entre las superficies libres aguas arriba y aguas abajo."
      }
    ],
    references:
      "Gilberto Sotelo Ávila, Hidráulica General Vol. 1 (Cap. 7, Orificios); Máximo Villón Béjar, Diseño de Estructuras Hidráulicas.",
    challenge: {
      question:
        "En un orificio de pared delgada con descarga libre ($C_c \\approx 0.62$, $C_v \\approx 0.98$), ¿por qué el coeficiente de descarga $C_d \\approx 0.61$ se parece mucho más a $C_c$ que a $C_v$?",
      hint: "Compara las magnitudes típicas de pérdida de área por contracción versus pérdida de velocidad.",
      answer:
        "Porque la contracción del chorro reduce el área efectiva casi en un 38% ($C_c \\approx 0.62$), mientras la fricción en el borde delgado apenas reduce la velocidad en un 2% ($C_v \\approx 0.98$)."
    }
  },

  str_gate: {
    title: "Compuertas Planas Verticales (Descarga Libre y Ahogada)",
    intuition:
      "Al pasar por debajo de una compuerta con abertura $a$, el agua acelera formando un chorro supercrítico en la vena contracta de tirante $y_{\\text{vc}} = C_c\\,a$. Si el nivel de cola aguas abajo $y_{\\text{cola}}$ es menor que el tirante conjugado $y_2$ correspondiente a $y_{\\text{vc}}$, el chorro sale libremente (descarga libre) y luego salta aguas abajo; si $y_{\\text{cola}} \\ge y_2$, el resalto es empujado contra la compuerta y la descarga queda ahogada.",
    assumptions: [
      "Canal rectangular horizontal o de pendiente suave con ancho igual al de la compuerta.",
      "Contracción vertical definida por el coeficiente $C_c$ ($C_c \\approx 0.61$ para compuerta vertical plana de borde agudo).",
      "Detección automática de régimen libre vs. ahogado comparando el tirante aguas abajo $y_{\\text{cola}}$ frente al tirante conjugado $y_2$ (criterio de Belanger / Henry)."
    ],
    equations: [
      {
        title: "Caudal bajo compuerta plana (descarga libre)",
        latex: "Q = C_d\\,b\\,a\\,\\sqrt{2g\\,y_1}, \\qquad C_d = \\frac{C_c\\,C_v}{\\sqrt{1 + \\dfrac{C_c\\,a}{y_1}}}",
        legend: "Donde $b$ es el ancho de la compuerta (m), $a$ la abertura vertical (m), $y_1$ el tirante aguas arriba (m), $C_c \\approx 0.61$ el coeficiente de contracción y $C_v$ el coeficiente de velocidad."
      },
      {
        title: "Vena contracta y criterio de ahogamiento",
        latex: "y_{\\text{vc}} = C_c\\,a, \\qquad y_2 = \\frac{y_{\\text{vc}}}{2}\\left(\\sqrt{1 + 8\\,\\mathrm{Fr}_{\\text{vc}}^2} - 1\\right)",
        legend: "Donde $y_{\\text{vc}}$ es el tirante en la vena contracta (m), $\\mathrm{Fr}_{\\text{vc}}$ el número de Froude en la vena contracta y $y_2$ el tirante conjugado límite (si $y_{\\text{cola}} > y_2$, la compuerta trabaja ahogada)."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 18); H. R. Henry (1950); Máximo Villón Béjar, Diseño de Estructuras Hidráulicas.",
    challenge: {
      question:
        "Si una compuerta pasa de descarga libre a descarga ahogada manteniendo fijos $y_1$ y la abertura $a$, ¿qué le sucede al caudal $Q$ que logra cruzar?",
      hint: "En descarga ahogada la contrapresión del nivel aguas abajo reduce la diferencia de carga efectiva sobre el chorro.",
      answer:
        "El caudal $Q$ disminuye porque la presión en la vena contracta deja de ser atmosférica y aumenta debido al nivel de cola aguas abajo, reduciendo la carga motriz efectiva."
    }
  },

  str_weir: {
    title: "Vertederos de Control y Aforador Parshall",
    intuition:
      "Un vertedero obliga al agua a pasar por encima de una cresta generando flujo crítico cerca del umbral; eso establece una relación unívoca entre una sola lectura de carga $H$ y el caudal $Q$. Los vertederos triangulares son ideales para caudales pequeños por su alta sensibilidad; los rectangulares (Francis), trapezoidales (Cipolletti) y cimacios (Creager) dominan grandes caudales; y el canal Parshall afora con mínima pérdida de carga y sin retener sedimentos.",
    assumptions: [
      "Descarga libre con lámina vertiente suficientemente aireada en vertederos de pared delgada (sin vacío bajo la napa).",
      "Carga $H$ medida aguas arriba de la cresta a una distancia de $3H$ a $4H$ para evitar la zona de abatimiento.",
      "En el aforador Parshall (flujo libre), la sumergencia $H_b / H_a$ permanece por debajo del límite de transición (60% en gargantas angostas, 70%–80% en gargantas anchas)."
    ],
    equations: [
      {
        title: "Vertedero rectangular de pared delgada (Francis)",
        latex: "Q_{\\text{rect}} = 1.84\\left(L - 0.1\\,n_c\\,H\\right) H^{3/2}",
        legend: "Donde $L$ es la longitud de cresta (m), $n_c$ el número de contracciones laterales (0, 1 o 2) y $H$ la carga medida sobre la cresta (m)."
      },
      {
        title: "Vertedero triangular y aforador Parshall",
        latex: "Q_{\\text{tri}} = \\frac{8}{15}\\,C_d\\sqrt{2g}\\,\\tan\\left(\\frac{\\theta}{2}\\right) H^{5/2}, \\qquad Q_{\\text{Parshall}} = C\\,H_a^n",
        legend: "Donde $\\theta$ es el ángulo de la escotadura triangular, $C_d$ el coeficiente de descarga, $H_a$ la carga aguas arriba de la garganta del Parshall (m), y $C$, $n$ coeficientes calibrados según el ancho de garganta $W$."
      }
    ],
    references:
      "Máximo Villón Béjar, Diseño de Estructuras Hidráulicas (Cap. 3, Vertederos y Aforador Parshall); Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 4 y 18).",
    challenge: {
      question:
        "¿Por qué el vertedero Cipolletti tiene taludes laterales exactamente de 1H:4V ($Z = 0.25$)?",
      hint: "Compara el efecto de las contracciones laterales en Francis con el área extra que aportan los triángulos laterales.",
      answer:
        "Porque la descarga adicional aportada por las dos áreas triangulares laterales de talud 1:4 compensa exactamente la reducción de caudal provocada por las contracciones laterales ($0.2\\,H$), permitiendo usar la fórmula sin contracciones $Q = 1.86\\,L\\,H^{3/2}$."
    }
  },

  str_lateral_weir: {
    title: "Vertedero Lateral (Flujo Espacialmente Variado)",
    intuition:
      "Un vertedero lateral se construye en una de las paredes del canal para aliviar excesos de caudal hacia un dren o aliviadero sin interrumpir el canal principal. A lo largo de su longitud $L$, el caudal $Q(x)$ disminuye continuamente conforme el agua derrama por la cresta de altura $w$; esto constituye un flujo espacialmente variado gobernado por la ecuación clásica de De Marchi.",
    assumptions: [
      "Canal prismático rectangular u homogéneo de energía específica aproximadamente constante ($E \\approx \\text{cte}$) a lo largo del vertedero lateral (hipótesis de De Marchi).",
      "La altura del umbral $w$ es uniforme en toda la longitud $L$ del vertedero lateral.",
      "Descarga libre sobre la cresta lateral, con caudal unitario proporcional a $(y - w)^{3/2}$."
    ],
    equations: [
      {
        title: "Ecuación de descarga lateral (De Marchi)",
        latex: "\\frac{dQ}{dx} = -q_{\\text{lat}} = -\\frac{2}{3}\\,C_d\\sqrt{2g}\\,(y - w)^{3/2}",
        legend: "Donde $q_{\\text{lat}}$ es el caudal vertido lateralmente por metro de longitud (m²/s), $w$ la altura de la cresta sobre el fondo (m), $y$ el tirante en la abscisa $x$ (m) y $C_d$ el coeficiente de descarga lateral."
      },
      {
        title: "Perfil superficial en flujo espacialmente variado",
        latex: "\\frac{dy}{dx} = \\frac{S_0 - S_f + \\dfrac{Q\\,q_{\\text{lat}}}{g\\,A^2}}{1 - \\mathrm{Fr}^2}",
        legend: "Donde $S_0$ es la pendiente de fondo, $S_f$ la pendiente de fricción, $Q$ el caudal en la sección $x$ (m³/s), $A$ el área mojada (m²) y $\\mathrm{Fr}$ el número de Froude; el caudal vertido total es $Q_{\\text{vertido}} = Q_1 - Q_2$."
      }
    ],
    references:
      "Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 12, Flujo espacialmente variado); G. De Marchi (1934); Máximo Villón Béjar, Diseño de Estructuras Hidráulicas.",
    challenge: {
      question:
        "En un vertedero lateral funcionando en régimen subcrítico ($\\mathrm{Fr} < 1$), ¿el tirante del agua dentro del canal principal sube o baja conforme avanzamos hacia aguas abajo?",
      hint: "Observa el signo del término $+Q\\,q_{\\text{lat}}/(g\\,A^2)$ y del denominador $(1 - \\mathrm{Fr}^2)$ en la ecuación de $dy/dx$.",
      answer:
        "El tirante sube hacia aguas abajo ($dy/dx > 0$ cuando $S_0 \\approx S_f$), porque al perder caudal la carga cinética $V^2/(2g)$ disminuye y se convierte en energía potencial (tirante $y$) al conservarse aproximadamente la energía específica $E$."
    }
  },

  str_transition: {
    title: "Transiciones Alabeadas (Método de Hinds / Villón)",
    intuition:
      "Cuando un canal trapezoidal de tierra cambia a un acueducto o sifón rectangular de concreto, un cambio brusco generaría vórtices, ondas estacionarias y fuertes pérdidas de carga. Una transición alabeada gira gradualmente los muros desde el talud $Z$ hasta vertical ($Z = 0$) siguiendo una curva parabólica suave (dos parábolas inversas tangentes en el punto medio), minimizando las pérdidas y guiando suavemente el espejo de agua.",
    assumptions: [
      "Ángulo típico de desviación del espejo de agua $\\alpha \\approx 12.5^\\circ$ a $22.5^\\circ$ (óptimo hidráulico de Hinds en torno a $12^\\circ 30'$ para salidas).",
      "Variación lineal o parabólica suave en dos tramos (inflexión en $x = L/2$) del semi-ancho de solera $b/2$ y del semi-ancho superficial $T/2$.",
      "Pérdida local proporcional a la variación de carga de velocidad: $h_f = K\\,|V_2^2/(2g) - V_1^2/(2g)|$ ($K \\approx 0.10$ en entrada, $K \\approx 0.20$ en salida)."
    ],
    equations: [
      {
        title: "Longitud de transición y pérdida local",
        latex: "L = \\frac{\\left|T_1 - T_2\\right|}{2\\tan(\\alpha)}, \\qquad h_{\\text{trans}} = K\\left|\\frac{V_2^2}{2g} - \\frac{V_1^2}{2g}\\right|",
        legend: "Donde $L$ es la longitud total de la transición (m), $T_1$ y $T_2$ los espejos de agua en los extremos (m), $\\alpha$ el ángulo de desviación lateral (°) y $K$ el coeficiente de pérdida de entrada o salida."
      },
      {
        title: "Ley de alabeo parabólico del talud",
        latex: "Z_x = Z_{\\text{trap}}\\left[1 - \\left(1 - \\frac{x}{L}\\right)^{1/2}\\right] \\quad \\text{(variación alabeada típica en salida)}",
        legend: "Donde $Z_x$ es el talud lateral (H:V) en la abscisa $x$ desde el tramo rectangular hacia la sección trapezoidal de talud $Z_{\\text{trap}}$."
      }
    ],
    references:
      "Máximo Villón Béjar, Diseño de Estructuras Hidráulicas (Cap. 1, Transiciones); Julian Hinds (1928), Trans. ASCE.",
    challenge: {
      question:
        "¿Por qué una transición de salida (expansión del flujo) tiene un coeficiente de pérdida $K \\approx 0.20$ mayor que una transición de entrada (contracción, $K \\approx 0.10$)?",
      hint: "Piensa en el gradiente de presión adverso en la capa límite cuando el flujo desacelera.",
      answer:
        "En una expansión el flujo se frena y la presión aumenta hacia aguas abajo (gradiente adverso), lo que favorece el desprendimiento de la capa límite y la formación de remolinos disipativos; en una contracción el gradiente favorable mantiene adherido el flujo."
    }
  },

  str_losses_friction: {
    title: "Pérdidas de Carga por Fricción y Locales",
    intuition:
      "A medida que el agua recorre un canal o tubería, pierde energía mecánica de dos maneras: de forma continua por rozamiento contra las paredes (pérdidas por fricción, estimadas mediante Manning, Chézy o Darcy–Weisbach) y de forma concentrada en codos, rejillas, cambios de sección o válvulas (pérdidas locales proporcionales a $V^2/(2g)$).",
    assumptions: [
      "Flujo estacionario e incompresible en tramo de longitud $L$ con sección característica constante.",
      "Para Darcy–Weisbach en canales abiertos se emplea el diámetro equivalente $D_{\\text{eq}} = 4\\,R$ y el factor de fricción $f$ vía Colebrook–White / Swamee–Jain.",
      "Las pérdidas locales se suman mediante el coeficiente global $\\sum K_{\\text{local}}$ aplicado a la carga de velocidad."
    ],
    equations: [
      {
        title: "Pérdida continua por fricción (Manning / Darcy–Weisbach)",
        latex: "h_f = \\left(\\frac{n\\,V}{R^{2/3}}\\right)^2 L = f\\,\\frac{L}{4R}\\,\\frac{V^2}{2g}",
        legend: "Donde $h_f$ es la pérdida por fricción (m), $n$ la rugosidad de Manning, $V$ la velocidad media (m/s), $R$ el radio hidráulico (m), $L$ la longitud del tramo (m) y $f$ el factor de fricción de Darcy–Weisbach."
      },
      {
        title: "Pérdidas locales y pérdida total",
        latex: "h_L = \\left(\\sum K_{\\text{local}}\\right)\\frac{V^2}{2g}, \\qquad h_{\\text{total}} = h_f + h_L",
        legend: "Donde $h_L$ son las pérdidas singulares (m), $\\sum K_{\\text{local}}$ es la suma de coeficientes de pérdida local y $h_{\\text{total}}$ la pérdida total de carga del tramo (m)."
      }
    ],
    references:
      "Gilberto Sotelo Ávila, Hidráulica General Vol. 1 (Cap. 8); Ven Te Chow, Hidráulica de Canales Abiertos (Cap. 5).",
    challenge: {
      question:
        "En régimen completamente turbulento rugoso, ¿de qué depende principalmente el factor de fricción $f$ de Darcy–Weisbach: del número de Reynolds o de la rugosidad relativa $\\varepsilon / (4R)$?",
      hint: "Recuerda la zona derecha horizontal del diagrama de Moody.",
      answer:
        "Depende casi exclusivamente de la rugosidad relativa $\\varepsilon / (4R)$ y deja de depender del número de Reynolds, pues la subcapa viscosa es más delgada que las asperezas de la pared."
    }
  },

  str_losses_seepage: {
    title: "Pérdidas por Infiltración en Canales sin Revestir",
    intuition:
      "En canales excavados en tierra sin revestimiento, una fracción importante del caudal conducido se filtra hacia el subsuelo a lo largo del perímetro mojado. Estas pérdidas dependen de la textura y permeabilidad del suelo, del tirante de agua (que impulsa el gradiente hidráulico), de la velocidad de conducción y del tiempo de contacto; decidir cuándo revestir un canal parte de cuantificar estas pérdidas.",
    assumptions: [
      "Fórmulas empíricas válidas para condiciones de suelos homogéneos en el tramo evaluado (arcillas, limos, arenas).",
      "Moritz y Etcheverry estiman tasas estacionarias de infiltración para canales en operación normal.",
      "Davis–Wilson incorpora la velocidad media y el espesor húmedo; Kostiakov modela la infiltración acumulada dependiente del tiempo de riego."
    ],
    equations: [
      {
        title: "Fórmula de Moritz (infiltración estacionaria)",
        latex: "S_{\\text{Moritz}} = 0.0375\\,C\\,\\sqrt{\\frac{Q}{V}} \\;\\left(\\text{m}^3/\\text{s por km}\\right)",
        legend: "Donde $S_{\\text{Moritz}}$ es la pérdida por infiltración por kilómetro, $C$ el coeficiente de permeabilidad del suelo (Moritz/Etcheverry), $Q$ el caudal (m³/s) y $V$ la velocidad media (m/s)."
      },
      {
        title: "Fórmulas de Davis–Wilson y Kostiakov",
        latex: "q_{\\text{DW}} = C_{\\text{DW}}\\,\\frac{y^{1/3}}{4 \\times 10^6 + 2000\\sqrt{V}}\\,P\\,L, \\qquad I(t) = k\\,t^a \\quad \\text{(Kostiakov)}",
        legend: "Donde $q_{\\text{DW}}$ es el caudal infiltrado (m³/s), $C_{\\text{DW}}$ el coeficiente de suelo de Davis–Wilson, $y$ el tirante (m), $P$ el perímetro mojado (m), $L$ la longitud (m), e $I(t)$ la infiltración acumulada en el tiempo $t$."
      }
    ],
    references:
      "Máximo Villón Béjar, Hidráulica de Canales / Diseño de Estructuras Hidráulicas (Pérdidas por infiltración); USBR Design of Small Canal Structures.",
    challenge: {
      question:
        "Según la fórmula de Moritz, ¿por qué un canal estrecho y profundo con velocidad moderada pierde menos agua por infiltración que uno ancho y somero conduciendo el mismo caudal $Q$ en el mismo suelo?",
      hint: "Analiza cómo cambia el cociente $A = Q/V$ y el perímetro mojado $P$ bajo un mismo suelo $C$.",
      answer:
        "Al aumentar la velocidad (menor $A = Q/V$) y emplear una sección hidráulicamente eficiente (menor $P$), disminuye tanto el área de contacto suelo-agua como el tiempo de residencia por kilómetro."
    }
  }
};

export const PROFILE_MATRIX = [
  {
    code: "M1",
    slopeClass: "M",
    slopeDesc: "Pendiente suave ($0 < S_0 < S_c$, $y_n > y_c$)",
    zone: 1,
    condition: "$y > y_n > y_c$",
    behavior: "Curva de remanso ascendente ($dy/dx > 0$). Asíntota $y \\to y_n$ aguas arriba; tiende a horizontal aguas abajo.",
    controlDir: "Aguas abajo (subcrítico, $\\mathrm{Fr} < 1$)",
    example: "Remanso generado por una presa derivadora o vertedor en un río de pendiente suave."
  },
  {
    code: "M2",
    slopeClass: "M",
    slopeDesc: "Pendiente suave ($0 < S_0 < S_c$, $y_n > y_c$)",
    zone: 2,
    condition: "$y_n > y > y_c$",
    behavior: "Curva de abatimiento descendente ($dy/dx < 0$). Asíntota $y \\to y_n$ aguas arriba; llega perpendicular a $y_c$ aguas abajo.",
    controlDir: "Aguas abajo (subcrítico, $\\mathrm{Fr} < 1$)",
    example: "Canal de pendiente suave que termina en una caída libre o pasa a una pendiente fuerte."
  },
  {
    code: "M3",
    slopeClass: "M",
    slopeDesc: "Pendiente suave ($0 < S_0 < S_c$, $y_n > y_c$)",
    zone: 3,
    condition: "$y_n > y_c > y$",
    behavior: "Curva ascendente ($dy/dx > 0$) en flujo supercrítico; suele terminar en un resalto hidráulico antes de alcanzar $y_c$.",
    controlDir: "Aguas arriba (supercrítico, $\\mathrm{Fr} > 1$)",
    example: "Chorro supercrítico saliendo bajo una compuerta plana hacia un canal de pendiente suave."
  },
  {
    code: "S1",
    slopeClass: "S",
    slopeDesc: "Pendiente fuerte ($S_0 > S_c$, $y_c > y_n$)",
    zone: 1,
    condition: "$y > y_c > y_n$",
    behavior: "Curva ascendente ($dy/dx > 0$) en flujo subcrítico; nace tras un resalto hidráulico y tiende a horizontal aguas abajo.",
    controlDir: "Aguas abajo (subcrítico, $\\mathrm{Fr} < 1$)",
    example: "Obstrucción (presa o compuerta cerrada) al final de un canal rápido o empinado."
  },
  {
    code: "S2",
    slopeClass: "S",
    slopeDesc: "Pendiente fuerte ($S_0 > S_c$, $y_c > y_n$)",
    zone: 2,
    condition: "$y_c > y > y_n$",
    behavior: "Curva descendente ($dy/dx < 0$) en flujo supercrítico acelerado que nace en $y_c$ y tiende asintóticamente a $y_n$.",
    controlDir: "Aguas arriba (supercrítico, $\\mathrm{Fr} > 1$)",
    example: "Transición de entrada desde un canal suave o embalse hacia una rápida de pendiente fuerte."
  },
  {
    code: "S3",
    slopeClass: "S",
    slopeDesc: "Pendiente fuerte ($S_0 > S_c$, $y_c > y_n$)",
    zone: 3,
    condition: "$y_c > y_n > y$",
    behavior: "Curva ascendente ($dy/dx > 0$) en flujo supercrítico desacelerado que tiende asintóticamente a $y_n$ aguas abajo.",
    controlDir: "Aguas arriba (supercrítico, $\\mathrm{Fr} > 1$)",
    example: "Descarga bajo una compuerta en canal empinado cuando la vena contracta es menor que $y_n$."
  },
  {
    code: "C1",
    slopeClass: "C",
    slopeDesc: "Pendiente crítica ($S_0 = S_c$, $y_n = y_c$)",
    zone: 1,
    condition: "$y > y_c = y_n$",
    behavior: "Curva ascendente ($dy/dx > 0$) en flujo subcrítico; tiende casi horizontalmente hacia el obstáculo aguas abajo.",
    controlDir: "Aguas abajo (subcrítico, $\\mathrm{Fr} < 1$)",
    example: "Vertedor o estrechamiento al final de un canal trazado con pendiente crítica."
  },
  {
    code: "C3",
    slopeClass: "C",
    slopeDesc: "Pendiente crítica ($S_0 = S_c$, $y_n = y_c$)",
    zone: 3,
    condition: "$y < y_c = y_n$",
    behavior: "Curva ascendente ($dy/dx > 0$) en flujo supercrítico que tiende hacia $y_c$ (usualmente termina en resalto).",
    controlDir: "Aguas arriba (supercrítico, $\\mathrm{Fr} > 1$)",
    example: "Salida bajo compuerta plana en un canal con pendiente igual a la crítica."
  },
  {
    code: "H2",
    slopeClass: "H",
    slopeDesc: "Pendiente horizontal ($S_0 = 0$, $y_n \\to \\infty$)",
    zone: 2,
    condition: "$y > y_c$",
    behavior: "Curva de abatimiento descendente ($dy/dx < 0$) en flujo subcrítico hacia el tirante crítico $y_c$ aguas abajo.",
    controlDir: "Aguas abajo (subcrítico, $\\mathrm{Fr} < 1$)",
    example: "Canal horizontal de laboratorio o conducción corta que descarga en caída libre."
  },
  {
    code: "H3",
    slopeClass: "H",
    slopeDesc: "Pendiente horizontal ($S_0 = 0$, $y_n \\to \\infty$)",
    zone: 3,
    condition: "$y < y_c$",
    behavior: "Curva ascendente ($dy/dx > 0$) en flujo supercrítico frenado por fricción hacia $y_c$ o un resalto hidráulico.",
    controlDir: "Aguas arriba (supercrítico, $\\mathrm{Fr} > 1$)",
    example: "Descarga bajo compuerta hacia un cuenco disipador o plataforma horizontal."
  },
  {
    code: "A2",
    slopeClass: "A",
    slopeDesc: "Pendiente adversa ($S_0 < 0$, sin $y_n$ real)",
    zone: 2,
    condition: "$y > y_c$",
    behavior: "Curva de abatimiento rápido descendente ($dy/dx < 0$) en flujo subcrítico hacia $y_c$.",
    controlDir: "Aguas abajo (subcrítico, $\\mathrm{Fr} < 1$)",
    example: "Tramo corto con contrapendiente ascendente antes de una caída libre."
  },
  {
    code: "A3",
    slopeClass: "A",
    slopeDesc: "Pendiente adversa ($S_0 < 0$, sin $y_n$ real)",
    zone: 3,
    condition: "$y < y_c$",
    behavior: "Curva ascendente ($dy/dx > 0$) en flujo supercrítico desacelerado rápidamente por gravedad contraria y fricción.",
    controlDir: "Aguas arriba (supercrítico, $\\mathrm{Fr} > 1$)",
    example: "Chorro supercrítico saliendo de una compuerta hacia una rampa de fondo ascendente."
  }
];
