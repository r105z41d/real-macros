// Pruebas de la «Lista de arreglos» de la auditoría (noviembre de 2026), una o más por arreglo,
// con el caso de «Cómo comprobarlo». Sin datos personales: se publican con la app. Ejecutar con:
//   node --test tests/        (en el repositorio publicado)
//   node --test app/tests/    (en la carpeta de trabajo)
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../calc.js');
const D = require('../datos.js');

function near(obtenido, esperado, tol, etiqueta) {
  assert.ok(Math.abs(obtenido - esperado) <= (tol == null ? 1e-6 : tol), `${etiqueta || ''}: esperado ${esperado}, obtenido ${obtenido}`);
}
const MUJER = { nombre: 'Prueba', sexo: 'm', modo: 'factor', peso: 55, altura: 158, edad: 45, factor: 1.4, ajuste: -500, protGkg: 2, grasaPct: 30 };
const HOMBRE = { nombre: 'Prueba', sexo: 'h', modo: 'factor', peso: 80, altura: 175, edad: 30, factor: 1.55, ajuste: -300, protGkg: 2, grasaPct: 30 };

// ---------- 1. Piso de calorías ----------

test('1. Piso de calorías: aviso rojo bajo 1.200 kcal (mujeres) o 1.500 (hombres)', () => {
  // La mujer del caso: 55 kg, 158 cm, 45 años, −500. TMB 1.151,5.
  const sedentaria = C.calcPerfil({ ...MUJER, factor: 1.2 });
  near(sedentaria.objetivo, 881.8, 1e-9, 'con el ×1,2 de antes');
  assert.ok(sedentaria.avisos.some(a => a.nivel === 'bad' && /1\.200/.test(a.texto)), 'aviso rojo con ×1,2');
  const r = C.calcPerfil(MUJER); // con el ×1,40 que queda como mínimo
  near(r.objetivo, 1112.1, 1e-9, '1.151,5 × 1,4 − 500');
  assert.ok(r.avisos.some(a => a.nivel === 'bad' && /1\.200/.test(a.texto)), 'sigue bajo 1.200: aviso rojo');
  assert.equal(C.chequeoGuias(MUJER, r).find(g => g.id === 'piso').estado, 'bad');
  const h = C.calcPerfil({ ...HOMBRE, ajuste: -1300 }); // 1.748,75 × 1,55 − 1.300 = 1.410,6
  assert.ok(h.objetivo < 1500 && h.avisos.some(a => a.nivel === 'bad' && /1\.500/.test(a.texto)), 'hombre bajo 1.500');
  const bien = C.calcPerfil(HOMBRE);
  assert.ok(!bien.avisos.some(a => a.nivel === 'bad'), 'un objetivo normal no tiene aviso rojo');
  assert.equal(C.chequeoGuias(HOMBRE, bien).find(g => g.id === 'piso').estado, 'ok');
});

test('1. Un objetivo de menos de 800 kcal no se guarda', () => {
  const p = { ...MUJER, ajuste: -1000 };            // 1.612,1 − 1.000 = 612,1
  const r = C.calcPerfil(p);
  assert.ok(r.objetivo < 800);
  assert.ok(r.avisos.some(a => a.nivel === 'bad' && /800/.test(a.texto)));
  const g = C.revisarGuardado(p);
  assert.equal(g.ok, false);
  near(g.minimo, 612.1, 1e-9);
  assert.match(g.error, /800/);
  const setecientos = { ...MUJER, ajuste: -(1612.1 - 700) };
  assert.equal(C.revisarGuardado(setecientos).ok, false, 'un objetivo de 700 kcal no se guarda');
  assert.equal(C.revisarGuardado(MUJER).ok, true, '1.112 kcal sí se guarda (con su aviso rojo)');
  assert.equal(C.revisarGuardado({ ...MUJER, peso: NaN }).ok, true, 'un perfil incompleto no se bloquea');
  // Con «según mi ejercicio» vale el día más bajo de la semana (los de descanso).
  const ent = { palBase: 1.4, dias: { lun: [{ nombre: 'Correr', met: 9.3, minutos: 60 }], mar: [], mie: [], jue: [], vie: [], sab: [], dom: [] } };
  const porDia = C.revisarGuardado({ ...p, modo: 'ejercicio' }, ent);
  assert.equal(porDia.ok, false);
  assert.equal(porDia.dia, 'mar', 'el primer día que baja de 800');
});

// ---------- 2. Menores de edad ----------

test('2. Menores de edad: edad mínima 18, con un mensaje que remite a pediatría o nutrición', () => {
  assert.equal(D.LIMITES.edad.min, 18);
  const v = D.validarPerfil({ nombre: 'Ana', sexo: 'm', edad: 15 });
  assert.equal(v.ok, false, 'edad 15 no se guarda');
  assert.match(v.error, /18 años/);
  assert.match(v.error, /pediatr/i);
  assert.match(v.error, /nutrici/i);
  assert.equal(D.validarPerfil({ nombre: 'Ana', sexo: 'm', edad: 18 }).ok, true);
  assert.equal(D.validarPerfil({ nombre: 'Ana', sexo: 'm' }).ok, true, 'la edad puede quedar vacía');
  assert.match(D.MENSAJE_MENOR, /18 años/);
});

// ---------- 3. Separador de miles ----------

test('3. Separador de miles: el último signo es el decimal; «1.250» son mil doscientos cincuenta', () => {
  const casos = [
    ['1.250', 1250], ['2.384,53', 2384.53], ['1 250', 1250], ['1,5', 1.5], ['1.5', 1.5], ['0.250', 0.25],
    ['1.000', 1000], ['12.500', 12500], ['1.250.000', 1250000], ['2,384.53', 2384.53], ['1 250,5', 1250.5],
    ['1,25', 1.25], ['1.25', 1.25], ['1.2500', 1.25], ['-1.000', -1000], ['300', 300], ['.5', 0.5], ['2,2', 2.2],
    ['1\u00a0250', 1250]
  ];
  for (const [txt, esperado] of casos) near(D.num(txt), esperado, 1e-9, '«' + txt + '»');
  for (const malo of ['', 'abc', '1.2.3', '1,2,3', '1.25.000', '12,345.6.7', '1..2', '5 kg']) {
    assert.ok(Number.isNaN(D.num(malo)), '«' + malo + '» no es un número');
  }
  // El caso de la auditoría: un déficit de «1.000» antes se guardaba como 1 kcal.
  assert.equal(D.validarPerfil({ nombre: 'X', sexo: 'h', ajuste: '-1.000' }).perfil.ajuste, -1000);
});

// ---------- 4. Peso de la olla ----------

const ARROZ = { id: 'arroz', nombre: 'Arroz blanco crudo', base: 100, kcal: 365, prot: 7.1, carbs: 80, grasa: 0.7 };
const AL = C.indexar([ARROZ]);

test('4. Peso de la olla: confirmar si es menos del 30 % o más del 400 % de los ingredientes', () => {
  const receta = peso => ({ nombre: 'Arroz', ingredientes: [{ ref: 'arroz', gramos: 500 }], pesoTotal: peso });
  const mal = D.validarReceta(receta('1,25'));
  assert.equal(mal.ok, false, '500 g de arroz con olla de 1,25 g');
  assert.equal(mal.confirmar, true, 'se puede confirmar si de verdad pesa eso');
  assert.match(mal.error, /0,25 %|30 %/);
  assert.equal(D.validarReceta(receta(2500)).ok, false, '500 % de los ingredientes');
  assert.equal(D.validarReceta({ ...receta('1,25'), pesoConfirmado: true }).ok, true, 'confirmado pasa la revisión de proporción');
  const bien = D.validarReceta(receta('1.250'));
  assert.equal(bien.ok, true);
  assert.equal(bien.receta.pesoTotal, 1250, '«1.250» son 1.250 g');
  near(C.totalReceta(bien.receta, AL).por100.kcal, 146, 1e-9, '1.825 kcal ÷ 1.250 g × 100');
  assert.equal(D.validarReceta(receta(150)).ok, true, '30 % justo');
  assert.equal(D.validarReceta(receta(2000)).ok, true, '400 % justo');
  assert.equal(D.validarReceta(receta('')).ok, true, 'sin peso de olla vale la suma de ingredientes');
});

test('4. Las recetas tienen el mismo tope de 950 kcal por 100 g que los alimentos', () => {
  const r = { nombre: 'Arroz', ingredientes: [{ ref: 'arroz', gramos: 500 }], pesoTotal: 1.25, pesoConfirmado: true };
  const t = C.totalReceta(r, AL);
  near(t.por100.kcal, 146000, 1e-6, 'el error de la auditoría');
  assert.equal(t.excede, true);
  const rev = C.revisarReceta(r, AL);
  assert.equal(rev.ok, false, 'olla de 1,25 g → error, aunque se confirme');
  assert.match(rev.error, /950 kcal/);
  assert.equal(C.revisarReceta({ ...r, pesoTotal: 1250 }, AL).ok, true);
  // Al importar, una receta imposible se omite con su motivo.
  const res = D.importar({ perfiles: [], alimentos: [], recetas: [] }, { alimentos: [ARROZ], recetas: [r] });
  assert.equal(res.state.recetas.length, 0);
  assert.match(res.errores.join(' '), /950 kcal/);
});

// ---------- 5. Escala de actividad de la FAO ----------

test('5. Escala de la FAO: ninguna opción baja de 1,40; un perfil con ×1,2 pasa a 1,40 con aviso', () => {
  assert.deepEqual(C.FACTORES.map(f => f.valor), [1.4, 1.55, 1.75, 2.0]);
  assert.ok(C.FACTORES.every(f => f.valor >= 1.4), 'ninguna opción baja de 1,40');
  assert.match(C.FACTORES[0].nombre + C.FACTORES[0].detalle, /sin ejercicio/i);
  assert.match(C.FACTORES[2].detalle, /hora/);
  assert.equal(D.LIMITES.factor.min, 1.4, 'un factor propio tampoco baja de 1,40');
  const v = D.validarPerfil({ nombre: 'Ana', sexo: 'm', factor: 1.2 });
  assert.equal(v.ok, true);
  assert.equal(v.perfil.factor, 1.4, '×1,2 → ×1,40');
  assert.match(v.aviso, /1,40/);
  const ligero = D.validarPerfil({ nombre: 'Ana', sexo: 'm', factor: 1.375 });
  assert.equal(ligero.perfil.factor, 1.4, '×1,375 → ×1,40');
  const propio = D.validarPerfil({ nombre: 'Ana', sexo: 'm', factor: 1.725 });
  assert.equal(propio.perfil.factor, 1.725, 'un factor de 1,40 o más se respeta (queda como «otro factor»)');
  assert.equal(propio.aviso, undefined);
  // Al importar, el aviso sale en el resumen; en los perfiles guardados, subirFactor hace lo mismo.
  const res = D.importar({ perfiles: [], alimentos: [], recetas: [] }, { perfiles: [{ nombre: 'Ana', sexo: 'm', factor: 1.2 }] });
  assert.equal(res.state.perfiles[0].factor, 1.4);
  assert.equal(res.avisos.length, 1);
  const guardado = { nombre: 'Ana', factor: 1.2 };
  assert.match(D.subirFactor(guardado), /1,40/);
  assert.equal(guardado.factor, 1.4);
  assert.equal(D.subirFactor({ nombre: 'Ana', factor: 1.55 }), null);
  assert.equal(D.validarPerfil({ nombre: 'Ana', sexo: 'm', factor: 0.9 }).ok, false, 'menos de 1 sigue siendo un error');
});

// ---------- 6. Perfil nuevo en Mantener ----------

test('6. Un perfil nuevo empieza en mantener (ajuste 0), no en déficit', () => {
  assert.equal(D.POR_DEFECTO.ajuste, 0);
  const p = D.perfilNuevo();
  assert.equal(p.ajuste, 0);
  const r = C.calcPerfil({ ...p, peso: 70, altura: 170, edad: 30 });
  assert.equal(r.objetivo, r.tdee, 'objetivo igual al mantenimiento');
  assert.equal(D.validarPerfil({ nombre: 'X', sexo: 'h' }).perfil.ajuste, 0, 'un archivo sin ajuste también');
});

// ---------- 7. Botones por ritmo ----------

test('7. Botones por ritmo: % del peso por semana → kcal con el peso del perfil', () => {
  assert.equal(C.ajustePorRitmo(-0.5, 80), -440, '80 kg y bajar 0,5 % → −440 kcal');
  assert.equal(C.ajustePorRitmo(-0.5, 60), -330, '60 kg → −330 kcal');
  assert.equal(C.ajustePorRitmo(-0.25, 80), -220);
  assert.equal(C.ajustePorRitmo(-0.75, 80), -660);
  assert.equal(C.ajustePorRitmo(0.25, 80), 220, 'subir 0,25 %');
  assert.equal(C.ajustePorRitmo(0.5, 80), 440, 'subir 0,5 %');
  assert.deepEqual(C.RITMOS, [-0.25, -0.5, -0.75, 0.25, 0.5]);
  near(C.ritmoSemanal(C.ajustePorRitmo(-0.5, 80), 80).pct, -0.5, 1e-9, 'y de vuelta: 0,5 % por semana');
  assert.ok(Number.isNaN(C.ajustePorRitmo(-0.5, NaN)), 'sin peso no hay ritmo');
});

// ---------- 8. Aviso al subir ----------

test('8. Con superávit, «Ojo» desde 0,5 % del peso por semana', () => {
  const ritmo = ajuste => C.chequeoGuias({ ...HOMBRE, peso: 80, ajuste }, C.calcPerfil({ ...HOMBRE, peso: 80, ajuste })).find(g => g.id === 'ritmo');
  const r500 = ritmo(500); // 500 × 7 ÷ 7.700 = 0,45 kg = 0,57 %
  assert.equal(r500.estado, 'info', '+500 kcal → 0,57 % por semana → aviso');
  assert.match(r500.nota, /0,25–0,5 %/);
  assert.equal(ritmo(300).estado, 'ok', '+300 → 0,34 % → sin aviso');
  assert.match(ritmo(300).guia, /subir 0,25–0,5 %/);
  assert.equal(ritmo(-440).estado, 'ok', 'bajar 0,5 % sigue bien');
  assert.equal(ritmo(-1200).estado, 'warn', 'bajar más de 1 % sigue en revisar');
});

// ---------- 9. Proteína en obesidad ----------

test('9. Con IMC de 30 o más, la proteína se calcula sobre el peso de IMC 25', () => {
  const p = { ...HOMBRE, peso: 140, altura: 175, protGkg: 2, ajuste: 0 };
  const r = C.calcPerfil(p);
  near(r.pesoProteina, 25 * 1.75 * 1.75, 1e-9, 'peso de referencia: 76,6 kg');
  near(r.macros.prot.g, 153.125, 1e-9, '2 g/kg × 76,6 kg ≈ 153 g, no 280');
  assert.equal(r.proteinaAjustada, true);
  assert.ok(r.avisos.some(a => /IMC 25/.test(a.texto)), 'se dice en pantalla');
  const normal = C.calcPerfil(HOMBRE); // IMC 26,1
  assert.equal(normal.proteinaAjustada, false);
  near(normal.macros.prot.g, 160, 1e-9, 'con IMC menor de 30, sobre el peso real');
  near(C.pesoProteina({ peso: 95, altura: 178 }), 95, 1e-9, 'IMC 29,98: peso real');
});

// ---------- 10. Condiciones de salud ----------

test('10. Condiciones de salud: sin déficit por defecto, aviso de hacerlo con su médico, y renal en 0,8 g/kg', () => {
  assert.deepEqual(Object.keys(D.CONDICIONES), ['embarazo', 'renal', 'diabetes', 'tca']);
  assert.deepEqual(D.perfilNuevo().condiciones, []);
  // Embarazo → ajuste 0 y aviso
  const emb = { ...MUJER, ajuste: -300, condiciones: ['embarazo'] };
  const cambiosEmb = D.ajustarPorCondiciones(emb);
  assert.equal(emb.ajuste, 0, 'embarazo → ajuste 0');
  assert.match(cambiosEmb.join(' '), /mantener/);
  const rEmb = C.calcPerfil(emb);
  assert.ok(rEmb.avisos.some(a => /médico o nutricionista/.test(a.texto) && /Embarazo/.test(a.texto)));
  // Enfermedad renal → aviso y 0,8 g/kg
  const ren = { ...HOMBRE, ajuste: 0, protGkg: 2, condiciones: ['renal'] };
  D.ajustarPorCondiciones(ren);
  assert.equal(ren.protGkg, 0.8, 'renal → 0,8 g/kg');
  const rRen = C.calcPerfil(ren);
  assert.ok(rRen.avisos.some(a => /renal/i.test(a.texto) && /0,8 g\/kg/.test(a.texto)));
  const protRen = C.chequeoGuias(ren, rRen).find(g => g.id === 'prot');
  assert.equal(protRen.estado, 'ok');
  assert.match(protRen.guia, /0,8/);
  const alta = { ...ren, protGkg: 1.5 };
  assert.equal(C.chequeoGuias(alta, C.calcPerfil(alta)).find(g => g.id === 'prot').estado, 'bad', 'más de 1,3 g/kg con enfermedad renal');
  // Diabetes y TCA: también sin déficit y con aviso
  for (const c of ['diabetes', 'tca']) {
    const p = { ...HOMBRE, ajuste: -300, condiciones: [c] };
    D.ajustarPorCondiciones(p);
    assert.equal(p.ajuste, 0, c + ' → ajuste 0');
    assert.ok(C.calcPerfil(p).avisos.some(a => /médico/.test(a.texto)), c + ' → aviso');
  }
  // Sin condiciones no cambia nada; las desconocidas se descartan al validar.
  const sin = { ...HOMBRE, condiciones: [] };
  assert.deepEqual(D.ajustarPorCondiciones(sin), []);
  assert.equal(sin.ajuste, -300);
  assert.deepEqual(D.validarPerfil({ nombre: 'X', sexo: 'm', condiciones: ['renal', 'otra', 'renal', '__proto__'] }).perfil.condiciones, ['renal']);
  assert.deepEqual(D.validarPerfil({ nombre: 'X', sexo: 'm' }).perfil.condiciones, []);
});

// ---------- 11. Calibrar con lo comido ----------

const SEMANA_7 = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
/** Plan de la semana como lo da totalesSemana: kcal por día y si tiene líneas. */
function plan(dias, kcal) {
  const porDia = {};
  SEMANA_7.forEach(d => { porDia[d] = { total: { kcal: dias.includes(d) ? kcal : 0 }, lineas: dias.includes(d) ? 3 : 0 }; });
  return { porDia, diasConPlan: dias.length, promedio: dias.length ? { kcal } : null };
}
/** Pesajes cada `cada` días desde `desde`, cambiando `kgSemana` por semana. */
function pesajes(desde, n, cada, kg0, kgSemana) {
  return Array.from({ length: n }, (_, i) => ({ fecha: C.fechaDeNum(C.diaNum(desde) + i * cada), kg: kg0 + kgSemana * (i * cada) / 7 }));
}

test('11. Calibrar: exige los 7 días planeados y dice cuáles faltan', () => {
  const regs = pesajes('2026-10-05', 12, 2, 80, 0); // 22 días, peso estable
  const c = C.calibrar({ registros: regs, plan: plan(['lun', 'mar', 'mie', 'jue', 'vie'], 2300) });
  assert.equal(c.listo, false, 'plan de lunes a viernes: no propone bajar el factor');
  assert.deepEqual(c.faltanDias, ['sab', 'dom']);
  assert.match(c.motivos.join(' '), /faltan sábado y domingo/i);
  const ok = C.calibrar({ registros: regs, plan: plan(SEMANA_7, 2300) });
  assert.equal(ok.listo, true);
  near(ok.real, 2300, 1e-6, 'peso estable: el mantenimiento real es lo que come');
});

test('11. Calibrar: pide 3 semanas de pesajes (6 o más)', () => {
  const corto = C.calibrar({ registros: pesajes('2026-10-05', 8, 2, 80, -0.5), plan: plan(SEMANA_7, 2300) }); // 14 días
  assert.equal(corto.listo, false);
  assert.match(corto.motivos.join(' '), /21 días/);
  const pocos = C.calibrar({ registros: pesajes('2026-10-05', 4, 7, 80, -0.5), plan: plan(SEMANA_7, 2300) }); // 21 días, 4 pesajes
  assert.equal(pocos.listo, false);
  assert.match(pocos.motivos.join(' '), /pesajes/);
  const bien = C.calibrar({ registros: pesajes('2026-10-05', 12, 2, 80, -0.5), plan: plan(SEMANA_7, 2300) });
  assert.equal(bien.listo, true);
  near(bien.tendencia.kgSemana, -0.5, 1e-9);
  near(bien.real, 2300 + 0.5 * 7700 / 7, 1e-6, '2.300 + 550');
});

test('11. Calibrar: salta las 2 primeras semanas tras un cambio (dieta nueva o creatina)', () => {
  // +1,2 kg en 14 días justo después de empezar creatina: es agua, no gasto.
  const regs = pesajes('2026-11-01', 8, 2, 80, 0.6);
  const c = C.calibrar({ registros: regs, plan: plan(SEMANA_7, 2600), cambio: '2026-11-01' });
  assert.equal(c.listo, false, 'no recalibra');
  assert.match(c.motivos.join(' '), /14 días/);
  // Sin marcar el cambio habría dado un mantenimiento falso (el caso de la auditoría: 1.944 en vez de 2.600).
  const sinCambio = C.calibrar({ registros: pesajes('2026-10-18', 12, 2, 80, 0.6), plan: plan(SEMANA_7, 2600) });
  assert.ok(sinCambio.real < 2100);
  const despues = pesajes('2026-11-01', 8, 2, 80, 0.6).concat(pesajes('2026-11-15', 12, 2, 81.2, 0));
  const ok = C.calibrar({ registros: despues, plan: plan(SEMANA_7, 2600), cambio: '2026-11-01' });
  assert.equal(ok.listo, true, 'pasadas 2 semanas y con 3 semanas más de pesajes, sí');
  near(ok.real, 2600, 1e-6);
  assert.equal(ok.desde, '2026-11-15');
});

test('11. Calibrar: las semanas marcadas «no seguí el plan» no cuentan', () => {
  const regs = pesajes('2026-10-12', 15, 2, 80, 0);  // del lunes 12 de octubre al 9 de noviembre, peso estable
  regs[4].kg = 82; regs[5].kg = 82.4;                 // la semana del 19 de octubre no se siguió el plan (20 y 22)
  const con = C.calibrar({ registros: regs, plan: plan(SEMANA_7, 2300) });
  const sin = C.calibrar({ registros: regs, plan: plan(SEMANA_7, 2300), excluidas: ['2026-10-19'] });
  assert.equal(sin.listo, true);
  near(sin.real, 2300, 1e-6, 'sin esa semana, el peso estable da lo que come');
  assert.ok(Math.abs(con.real - 2300) > 50, 'con esa semana, el resultado se desvía');
  assert.ok(sin.n < con.n);
});

// ---------- 12. Peso promedio ----------

test('12. «Usar peso» propone el promedio de los últimos 7 días, no el último pesaje', () => {
  const regs = [{ fecha: '2026-11-20', kg: 80.0 }, { fecha: '2026-11-22', kg: 81.2 }, { fecha: '2026-11-24', kg: 79.6 }];
  const r = C.pesoReciente(regs);
  near(r.kg, 80.3, 1e-9, 'propone 80,3');
  assert.equal(r.n, 3);
  const viejos = [{ fecha: '2026-11-01', kg: 85 }].concat(regs);
  assert.equal(C.pesoReciente(viejos).kg, 80.3, 'lo de hace más de 7 días no cuenta');
  assert.equal(C.pesoReciente([]), null);
});

// ---------- 13. Cintura ----------

test('13. Cintura: relación cintura/estatura con los cortes de NICE', () => {
  const r = C.cinturaEstatura(90, 170);
  near(r.ratio, 90 / 170, 1e-12, '0,53');
  assert.equal(r.categoria, 'riesgo aumentado', '170 cm y 90 cm → 0,53');
  assert.equal(C.cinturaEstatura(80, 170).categoria, 'sano', 'menos de 0,5');
  assert.equal(C.cinturaEstatura(85, 170).categoria, 'riesgo aumentado', '0,5 justo');
  assert.equal(C.cinturaEstatura(102, 170).categoria, 'riesgo alto', '0,6 o más');
  assert.equal(C.cinturaEstatura(null, 170), null, 'sin cintura no hay relación');
  // Campo opcional del perfil, y su chequeo junto al IMC.
  assert.equal(D.perfilNuevo().cintura, null);
  assert.equal(D.validarPerfil({ nombre: 'X', sexo: 'h', cintura: '90' }).perfil.cintura, 90);
  assert.equal(D.validarPerfil({ nombre: 'X', sexo: 'h' }).perfil.cintura, null);
  assert.equal(D.validarPerfil({ nombre: 'X', sexo: 'h', cintura: 9 }).ok, false, '9 cm es un error de unidad');
  const p = { ...HOMBRE, altura: 170, cintura: 90 };
  const g = C.chequeoGuias(p, C.calcPerfil(p)).find(x => x.id === 'cintura');
  assert.equal(g.estado, 'warn');
  assert.match(g.valor, /0,53/);
  assert.equal(C.chequeoGuias(HOMBRE, C.calcPerfil(HOMBRE)).find(x => x.id === 'cintura'), undefined, 'sin cintura no sale');
  assert.equal(C.calcPerfil(HOMBRE).valido, true, 'la cintura no es obligatoria para calcular');
});

// ---------- 15. Fuentes de alimentos y crudo o cocido ----------

test('15. Fuentes de alimentos: primero la tabla del ICBF y USDA; campo «crudo o cocido»', () => {
  const f = D.FUENTES_ALIMENTOS;
  assert.deepEqual(f.map(x => x.id), ['icbf', 'usda', 'fatsecret', 'fitia'], 'ICBF y USDA primero');
  assert.match(f[0].url('arroz'), /^https:\/\/www\.icbf\.gov\.co\//);
  assert.match(f[1].url('arroz'), /^https:\/\/fdc\.nal\.usda\.gov\//);
  assert.equal(f[0].confiable && f[1].confiable, true);
  assert.equal(f[2].confiable || f[3].confiable, false, 'FatSecret y Fitia son bases colaborativas');
  assert.deepEqual(Object.keys(D.ESTADOS_ALIMENTO), ['crudo', 'cocido', '']);
  const base = { nombre: 'Arroz', base: 100, kcal: 130, prot: 2.7, carbs: 28, grasa: 0.3 };
  assert.equal(D.validarAlimento({ ...base, estado: 'cocido' }).alimento.estado, 'cocido');
  assert.equal(D.validarAlimento({ ...base, estado: 'frito' }).alimento.estado, '', 'otro valor → no aplica');
  assert.equal(D.validarAlimento(base).alimento.estado, '');
});

// ---------- 16. Nota sobre las 7.700 kcal ----------

test('16. Junto al ritmo semanal, la nota de que 7.700 kcal por kg es una aproximación', () => {
  assert.match(C.NOTA_7700, /7\.700/);
  assert.match(C.NOTA_7700, /más despacio/);
  assert.match(C.NOTA_7700, /Hall/);
});

// ---------- 17. Qué MET elegir en kickboxing ----------

test('17. Kickboxing: nota con las dos opciones del Compendio según el ritmo', () => {
  const ACT = require('../actividades.js');
  for (const codigo of ['15457', '15430']) {
    const n = ACT.notaDe(codigo);
    assert.match(n, /7,3/, codigo);
    assert.match(n, /10,3/, codigo);
    assert.match(n, /ritmo/, codigo);
  }
  assert.equal(ACT.notaDe('02068'), null, 'las demás actividades no tienen nota');
  assert.equal(ACT.notaDe('__proto__'), null);
});

// ---------- 18. Aviso desde los 60 años ----------

test('18. Desde los 60 años, aviso de que los MET del Compendio de adultos son para 19 a 59', () => {
  assert.match(C.avisoEdadEjercicio(65), /60 años/);
  assert.match(C.avisoEdadEjercicio(65), /19 a 59/);
  assert.match(C.avisoEdadEjercicio(60), /60 años/);
  assert.equal(C.avisoEdadEjercicio(59), null);
  assert.equal(C.avisoEdadEjercicio(null), null);
});

// ---------- 19. Rangos, textos y aviso médico ----------

test('19. Grasa 20–35 % (RIEN) con la nota de la OMS; proteína «Bien» desde 1,6', () => {
  assert.deepEqual(C.RANGOS.grasaPct, { min: 20, max: 35 });
  const g = (pct) => C.chequeoGuias({ ...HOMBRE, grasaPct: pct }, C.calcPerfil({ ...HOMBRE, grasaPct: pct })).find(x => x.id === 'grasa');
  assert.equal(g(33).estado, 'ok', '33 % está dentro de la RIEN');
  assert.match(g(33).nota, /OMS/);
  assert.match(g(33).guia, /20–35 %/);
  assert.equal(g(38).estado, 'warn');
  assert.ok(!C.calcPerfil({ ...HOMBRE, grasaPct: 33 }).avisos.some(a => /grasa/i.test(a.texto)), 'sin aviso de grasa con 33 %');
  const prot = (gkg) => C.chequeoGuias({ ...HOMBRE, protGkg: gkg }, C.calcPerfil({ ...HOMBRE, protGkg: gkg })).find(x => x.id === 'prot');
  assert.notEqual(prot(1.5).estado, 'ok', '1,5 g/kg ya no sale «Bien»');
  assert.equal(prot(1.6).estado, 'ok');
});

test('19. Sin «tu hoja» ni «tu nota» en la app, y con aviso de que no reemplaza al médico', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const dir = path.join(__dirname, '..');
  const archivos = fs.readdirSync(dir).filter(n => /\.(js|html)$/.test(n));
  assert.ok(archivos.includes('index.html') && archivos.includes('calc.js'));
  for (const n of archivos) {
    const txt = fs.readFileSync(path.join(dir, n), 'utf8');
    assert.ok(!/tu hoja|tu nota/i.test(txt), n + ' no menciona «tu hoja» ni «tu nota»');
  }
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.match(html, /no reemplaza a un médico ni a un nutricionista/);
});

// ---------- 20. «Hoy» y copia de seguridad ----------

test('20. «Hoy» se calcula con la fecha del momento, y cuánto falta para la medianoche', () => {
  assert.equal(C.diaSemana(new Date(2026, 10, 30, 23, 59)), 'lun', 'lunes 30 de noviembre, antes de medianoche');
  assert.equal(C.diaSemana(new Date(2026, 11, 1, 0, 1)), 'mar', 'pasada la medianoche, martes');
  assert.equal(C.diaSemana(new Date(2026, 10, 29, 12)), 'dom');
  assert.equal(C.msHastaMedianoche(new Date(2026, 10, 30, 23, 59, 0, 0)), 60 * 1000);
  assert.equal(C.fechaLocal(new Date(2026, 0, 5, 8)), '2026-01-05');
});

test('20. Recordar «Descargar copia completa» a los 30 días sin copia', () => {
  assert.equal(C.necesitaCopia('2026-10-01', '2026-10-31'), true, '30 días');
  assert.equal(C.necesitaCopia('2026-10-02', '2026-10-31'), false, '29 días');
  assert.equal(C.necesitaCopia(null, '2026-10-31'), false, 'sin fecha de referencia no se molesta');
});

// ---------- 21. Fibra ----------

test('21. Fibra: campo opcional en alimentos, total del día y meta de 25 g (OMS)', () => {
  const base = { nombre: 'Lentejas', base: 100, kcal: 116, prot: 9, carbs: 20, grasa: 0.4 };
  assert.equal(D.validarAlimento({ ...base, fibra: '7,9' }).alimento.fibra, 7.9);
  assert.equal(D.validarAlimento(base).alimento.fibra, null, 'sin dato: vacío, no 0');
  assert.equal(D.validarAlimento({ ...base, fibra: -1 }).ok, false);
  const al = C.indexar([
    { id: 'len', nombre: 'Lentejas', base: 100, kcal: 116, prot: 9, carbs: 20, grasa: 0.4, fibra: 8 },
    { id: 'arr', nombre: 'Arroz', base: 100, kcal: 130, prot: 2.7, carbs: 28, grasa: 0.3, fibra: 0.4 },
    { id: 'pol', nombre: 'Pollo', base: 100, kcal: 165, prot: 31, carbs: 0, grasa: 3.6, fibra: null }
  ]);
  const rec = C.indexar([{ id: 'r', nombre: 'Lentejas con arroz', ingredientes: [{ ref: 'len', gramos: 200 }, { ref: 'arr', gramos: 200 }], pesoTotal: 800 }]);
  const items = [
    { tipo: 'alimento', ref: 'len', gramos: 150 },   // 12 g
    { tipo: 'receta', ref: 'r', gramos: 400 },       // la mitad de la olla: (16 + 0,8) ÷ 2 = 8,4 g
    { tipo: 'alimento', ref: 'pol', gramos: 200 }    // sin dato
  ];
  const f = C.fibraDia(items, al, rec);
  near(f.g, 20.4, 1e-9);
  assert.equal(f.sinDato, 1, 'el pollo no tiene dato de fibra');
  assert.match(C.avisoFibra(18), /25 g/, 'un día con 18 g de fibra muestra el aviso');
  assert.equal(C.avisoFibra(25), null);
  assert.equal(C.META_FIBRA, 25);
});
