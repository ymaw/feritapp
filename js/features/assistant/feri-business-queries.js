const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const dateLabel = value => value ? new Date(value).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' }) : 'sin fecha';
const norm = value => String(value || '').toLocaleLowerCase('es-AR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

const editDistance = (left, right) => {
  const a = norm(left), b = norm(right);
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
};
const suggestClientNames = (query, names) => {
  const needle = norm(query);
  if (!needle || needle.length < 3) return [];
  return names.map(name => {
    const full = norm(name);
    const parts = full.split(/\s+/);
    const distance = Math.min(editDistance(needle, full), ...parts.map(part => editDistance(needle, part)));
    return { name, distance };
  }).filter(item => item.distance <= (needle.length <= 5 ? 2 : 3))
    .sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name, 'es'))
    .slice(0, 3).map(item => item.name);
};


function resolveSalesPeriod(question, referenceDate = new Date(), weekStartDay = 1) {
  const q = norm(question);
  const now = new Date(referenceDate);
  const weekStart = date => {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const offset = (result.getDay() - weekStartDay + 7) % 7;
    result.setDate(result.getDate() - offset);
    result.setHours(0, 0, 0, 0);
    return result;
  };
  const range = (start, end, label) => ({ start, end, label });
  const monthNames = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const validDate = (year, month, day) => {
    const date = new Date(year, month, day);
    return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
  };
  const parseNumericDate = value => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-').map(Number);
      return validDate(year, month - 1, day);
    }
    const parts = value.split(/[/-]/).map(Number);
    if (parts.length < 2 || parts.length > 3) return null;
    const day = parts[0], month = parts[1] - 1;
    let year = parts[2] || now.getFullYear();
    if (year < 100) year += 2000;
    return validDate(year, month, day);
  };
  const numericRange = q.match(/(?:desde|del|entre(?: el)?)\s+(?:el\s+)?(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2})\s+(?:hasta|al|a|y)\s+(?:el\s+)?(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2})/);
  if (numericRange) {
    const start = parseNumericDate(numericRange[1]);
    let inclusiveEnd = parseNumericDate(numericRange[2]);
    if (start && inclusiveEnd && inclusiveEnd < start && !/[/-]\d{2,4}$/.test(numericRange[2])) {
      inclusiveEnd = validDate(inclusiveEnd.getFullYear() + 1, inclusiveEnd.getMonth(), inclusiveEnd.getDate());
    }
    if (start && inclusiveEnd && inclusiveEnd >= start) {
      const end = new Date(inclusiveEnd);
      end.setDate(end.getDate() + 1);
      return range(start, end, 'del ' + start.toLocaleDateString('es-AR') + ' al ' + inclusiveEnd.toLocaleDateString('es-AR'));
    }
  }
  const namedRange = /\bsemana\s+del\s+\d{1,2}\s+(?:al|a)\s+\d{1,2}\s+de\s+/.test(q) ? null : q.match(/(?:desde|del|entre(?: el)?)\s+(?:el\s+)?(\d{1,2})\s+(?:al|a|hasta|y)\s+(?:el\s+)?(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+(\d{4}))?/);
  if (namedRange) {
    const monthName = namedRange[3] === 'setiembre' ? 'septiembre' : namedRange[3];
    const month = monthNames.indexOf(monthName);
    let year = Number(namedRange[4]) || now.getFullYear();
    if (!namedRange[4] && month > now.getMonth()) year--;
    const start = validDate(year, month, Number(namedRange[1]));
    let inclusiveEnd = validDate(year, month, Number(namedRange[2]));
    if (start && inclusiveEnd && inclusiveEnd < start) {
      const nextMonth = new Date(year, month + 1, Number(namedRange[2]));
      inclusiveEnd = nextMonth.getDate() === Number(namedRange[2]) ? nextMonth : null;
    }
    if (start && inclusiveEnd && inclusiveEnd >= start) {
      const end = new Date(inclusiveEnd);
      end.setDate(end.getDate() + 1);
      return range(start, end, 'del ' + start.getDate() + ' al ' + inclusiveEnd.getDate() + ' de ' + monthName + ' de ' + year);
    }
  }
  if (/quincena pasada|quincena anterior|ultima quincena|la quincena previa/.test(q)) {
    if (now.getDate() <= 15) {
      return range(new Date(now.getFullYear(), now.getMonth() - 1, 16), new Date(now.getFullYear(), now.getMonth(), 1), 'la quincena pasada');
    }
    return range(new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth(), 16), 'la quincena pasada');
  }
  if (/esta quincena|quincena actual|quincena en curso/.test(q)) {
    const start = now.getDate() <= 15
      ? new Date(now.getFullYear(), now.getMonth(), 1)
      : new Date(now.getFullYear(), now.getMonth(), 16);
    const end = now.getDate() <= 15
      ? new Date(now.getFullYear(), now.getMonth(), 16)
      : new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return range(start, end, 'esta quincena');
  }
  const explicitDays = q.match(/semana(?: del)?\s+(\d{1,2})\s+(?:al|a)\s+(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+(\d{4}))?/);
  if (explicitDays) {
    const monthName = explicitDays[3] === 'setiembre' ? 'septiembre' : explicitDays[3];
    const month = monthNames.indexOf(monthName);
    const year = Number(explicitDays[4]) || now.getFullYear();
    const start = new Date(year, month, Number(explicitDays[1]));
    const end = new Date(year, month, Number(explicitDays[2]) + 1);
    if (end <= start) end.setMonth(end.getMonth() + 1);
    return range(start, end, 'la semana del ' + Number(explicitDays[1]) + ' al ' + Number(explicitDays[2]) + ' de ' + monthName);
  }
  const ordinalWeeks = { primera:1, primer:1, segunda:2, tercer:3, tercera:3, cuarta:4, cuarto:4, quinta:5, quinto:5, ultima:5, ultimo:5 };
  const ordinalMatch = q.match(/(?:la\s+)?(primera|primer|segunda|tercera|tercer|cuarta|cuarto|quinta|quinto|ultima|ultimo)\s+semana\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+(\d{4}))?/);
  const weekNumber = q.match(/(?:la\s+)?semana\s+(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+(\d{4}))?/);
  if (ordinalMatch || weekNumber) {
    const monthNameRaw = ordinalMatch ? ordinalMatch[2] : weekNumber[2];
    const monthName = monthNameRaw === 'setiembre' ? 'septiembre' : monthNameRaw;
    const month = monthNames.indexOf(monthName);
    const year = Number((ordinalMatch || weekNumber)[3]) || now.getFullYear();
    const index = ordinalMatch ? ordinalWeeks[ordinalMatch[1]] : Number(weekNumber[1]);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDay = Math.min((index - 1) * 7 + 1, daysInMonth + 1);
    const endDay = Math.min(startDay + 7, daysInMonth + 1);
    const start = new Date(year, month, startDay);
    const end = new Date(year, month, endDay);
    const label = ordinalMatch ? 'la ' + ordinalMatch[1] + ' semana de ' + monthName : 'la semana ' + index + ' de ' + monthName;
    return range(start, end, label);
  }
  const monthMatch = q.match(/\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+(\d{4}))?\b/);
  if (monthMatch && /venta|vendi|factur|cuant|cuanto|total|mes|mensual/.test(q)) {
    const monthName = monthMatch[1] === 'setiembre' ? 'septiembre' : monthMatch[1];
    const month = monthNames.indexOf(monthName);
    let year = Number(monthMatch[2]) || now.getFullYear();
    if (!monthMatch[2] && month > now.getMonth()) year--;
    return range(new Date(year, month, 1), new Date(year, month + 1, 1), monthName + ' de ' + year);
  }
  if (/mes pasado|mes anterior|ultimo mes|el mes previo/.test(q)) {
    return range(new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth(), 1), 'el mes pasado');
  }
  if (/este mes|mes actual|mensual/.test(q)) {
    return range(new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth() + 1, 1), 'este mes');
  }
  if (/semana pasada|semana anterior|ultima semana|la semana previa/.test(q)) {
    const end = weekStart(now);
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    return range(start, end, 'la semana pasada');
  }
  if (/esta semana|semana actual|semanal/.test(q)) {
    const start = weekStart(now);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return range(start, end, 'esta semana');
  }
  return null;
}

export function canHandleBusinessQuestion(question) {
  const q = norm(question);
  return /(cuant|cuanto|cuanta|cuantos|cuantas|total|factur|vendi|vendido|debe|deben|deuda|cobrar|cobro|pendiente|entregas? pendientes|que entregas|ultimas ventas|ultimos movimientos|clientes registrados|que clientes|lista de clientes|historial de|compras? de|ultima compra|compro|le vendi|ventas? (esta semana|este mes|recientes|ultimas|de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)|en (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)|la semana pasada|semana pasada)|stock|inventario|prendas?|catalogo|archivadas?|publicadas?|sin publicar|disponibles?|quincena|semana pasada|semana anterior|ultima semana|la semana previa|mes pasado|mes anterior|ultimo mes|el mes previo|(?:primera|primer|segunda|tercera|tercer|cuarta|cuarto|quinta|quinto|ultima|ultimo) semana de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre))/.test(q);
}

export function answerBusinessQuestion(question, snapshot) {
  if (snapshot?.error) return 'No pude acceder a los datos del negocio en este momento. Revisá tu conexión e intentá nuevamente.';
  if (!snapshot?.ready) return 'Estoy terminando de cargar la información de tu tienda. Volvé a preguntarme en unos segundos.';
  const q = norm(question);
  const all = Array.isArray(snapshot?.sales) ? snapshot.sales : [];
  const currentWeek = Array.isArray(snapshot?.currentWeekSales) ? snapshot.currentWeekSales : [];
  const previousWeek = Array.isArray(snapshot?.previousWeekSales) ? snapshot.previousWeekSales : [];
  const clients = Array.isArray(snapshot?.clients) ? snapshot.clients : [];
  const money = value => currency.format(Number(value) || 0);
  const sum = items => items.reduce((total, item) => total + (Number(item.precio) || 0), 0);
  const unpaid = items => items.filter(item => !item.pagado);
  const pendingDelivery = items => items.filter(item => !item.entregado);

  const currentWeekIntent = /esta semana|semana actual|semanal/.test(q);
  const previousWeekIntent = /semana pasada|semana anterior|ultima semana|la semana previa/.test(q);
  const requestedPeriod = resolveSalesPeriod(question, snapshot?.referenceDate || new Date(), Number.isInteger(snapshot?.weekStartDay) ? snapshot.weekStartDay : 1);

  const cleanQuestion = String(question || '').replace(/[?!.]+$/g, '').trim();
  const periodlessQuestion = q
    .replace(/[¿?¡!.,]/g, ' ')
    .replace(/^\s+|\s+$/g, '')
    .replace(/\b(?:la\s+)?(?:semana pasada|semana anterior|ultima semana|la semana previa|esta semana|semana actual)\b/g, '')
    .replace(/\b(?:esta|la|ultima|pasada|anterior|actual|en curso)?\s*quincena\b/g, '')
    .replace(/\b(?:desde|del|entre)\s+(?:el\s+)?\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\s+(?:hasta|al|a|y)\s+(?:el\s+)?\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g, '')
    .replace(/\b(?:desde|del|entre)\s+(?:el\s+)?\d{1,2}\s+(?:al|a|hasta|y)\s+(?:el\s+)?\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+\d{4})?\b/g, '')
    .replace(/\b(?:primera|primer|segunda|tercera|tercer|cuarta|cuarto|quinta|quinto|ultima|ultimo)\s+semana\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/g, '')
    .replace(/\bsemana(?: del)?\s+\d{1,2}\s+(?:al|a)\s+\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+\d{4})?\b/g, '')
    .replace(/\b(?:la\s+)?semana\b/g, '')
    .replace(/\b(?:el\s+)?(?:mes pasado|mes anterior|ultimo mes|este mes|mes actual)\b/g, '')
    .replace(/\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+\d{4})?\b/g, '')
    .replace(/^(?:(?:cuanto|cuanta|cuantos|cuantas|articulos?|que articulos|que cosas|que|mostrame|decime|quiero saber|vendi|vendio|compro|compra|compras|total|facture|facturacion|ventas?)\s+)+/g, '')
    .replace(/\s+/g, ' ').trim();
  const hasKnownClient = periodlessQuestion.length >= 3 && clients.some(name => {
    const normalized = norm(name);
    return normalized === periodlessQuestion || normalized.includes(periodlessQuestion) || periodlessQuestion.includes(normalized);
  });
  const hasFuzzyClient = periodlessQuestion.length >= 3 && suggestClientNames(periodlessQuestion, clients).length > 0;
  const clientListIntent = /(?:cuantos|cuantas|lista de clientes|clientes registrados|clientes tengo|que clientes)/.test(q);
  const explicitClientIntent = !clientListIntent
    && /(?:compro|compra|compras|vendio|le vendi|historial|debe|cliente)/.test(q)
    && /cuant|comp|vend|historial|debe|cliente/.test(q);
  const clientIntent = explicitClientIntent || (!!requestedPeriod && (hasKnownClient || hasFuzzyClient));
  if (clientIntent) {
    let clientName = q
      .replace(/[¿?¡!.,]/g, ' ')
      .replace(/^\s+/, '')
      .replace(/^(?:(?:cuanto|cuanta|cuantos|cuantas|articulos?|que articulos|que cosas|que|mostrame|decime|quiero saber)\s+)+/,'')
      .replace(/^(?:compro|compr[oó]|compra|compras|vendi|vendio|vendio|le vendi|historial|debe)\s+(?:a\s+)?/,'');
    clientName = clientName
      .replace(/\b(?:la\s+)?(?:primera|primer|segunda|tercera|tercer|cuarta|cuarto|quinta|quinto|ultima|ultimo)\s+semana\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+\d{4})?\b/g,'')
      .replace(/\b(?:la\s+)?(?:semana\s+pasada|semana\s+anterior|ultima\s+semana|esta\s+semana|semana\s+actual)\b/g,'')
      .replace(/\b(?:el\s+)?(?:mes\s+pasado|mes\s+anterior|ultimo\s+mes|este\s+mes|mes\s+actual)\b/g,'')
      .replace(/\b(?:semana\s+\d{1,2}\s+de\s+)?(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+\d{4})?\b/g,'')
      .replace(/\b(?:del?\s+)?\d{1,2}\s+(?:al|a)\s+\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+\d{4})?\b/g,'')
      .replace(/\b(?:la\s+)?semana\b/g,'')
      .replace(/^(?:de|para|a)\s+/,'')
      .replace(/\s+(?:de|para|a|la|el)$/,'')
      .replace(/\s+/g,' ').trim();
    if (clientName.length >= 2) {
      const exactCandidates = clients.filter(name => norm(name) === clientName);
      const candidates = exactCandidates.length
        ? exactCandidates
        : clients.filter(name => {
            const normalized = norm(name);
            return normalized.includes(clientName) || clientName.includes(normalized);
          });
      if (candidates.length > 1) return 'Encontré más de un cliente que coincide con «' + clientName + '». ¿A cuál te referís?\n' + candidates.slice(0, 3).map((name, index) => (index + 1) + '. ' + name).join('\n') + '\nDecime el nombre completo para consultar las compras correctas.';
      if (!candidates.length) {
        const suggestions = suggestClientNames(clientName, clients);
        if (suggestions.length) return 'No encontré un cliente con el nombre exacto «' + clientName + '». ¿Quizás te referís a alguno de estos?\n' + suggestions.map((name, index) => (index + 1) + '. ' + name).join('\n') + '\nDecime cuál es y mantengo el período de tu consulta.';
      }
      const wanted = candidates.length === 1 ? norm(candidates[0]) : clientName;
      const clientRows = all.filter(item => norm(item.cliente) === wanted || (candidates.length === 0 && norm(item.cliente).includes(wanted)));
      const selectedWeek = currentWeekIntent ? currentWeek : previousWeekIntent ? previousWeek : null;
      const selectedIds = selectedWeek ? new Set(selectedWeek.map(item => item.id)) : null;
      const rows = selectedIds
        ? clientRows.filter(item => selectedIds.has(item.id))
        : requestedPeriod ? clientRows.filter(item => {
            const date = new Date(item.fecha);
            return !Number.isNaN(date.getTime()) && date >= requestedPeriod.start && date < requestedPeriod.end;
          }) : clientRows;
      if (rows.length) {
        const pending = unpaid(rows);
        const latest = rows.slice().sort((a,b) => new Date(b.fecha)-new Date(a.fecha));
        const history = latest.slice(0, 8).map(item =>
          '• ' + (item.articulo || 'Artículo') + ' · ' + money(item.precio) + ' · ' +
          (item.pagado ? 'Abonado' : 'Debe') + ' · ' + (item.entregado ? 'Entregado' : 'Pendiente de entrega') + ' · ' + dateLabel(item.fecha)
        );
        const label = requestedPeriod ? ' ' + requestedPeriod.label : ' en todo el historial';
        return (candidates[0] || clientName) + ' compró ' + rows.length + (rows.length === 1 ? ' artículo' : ' artículos') +
          label + ' por ' + money(sum(rows)) + '. Cobrado: ' + money(sum(rows.filter(item => item.pagado))) +
          '. Pendiente de cobro: ' + money(sum(pending)) + '.\nHistorial reciente:\n' + history.join('\n');
      }
      return 'No encontré compras de «' + (candidates[0] || clientName) + '»' +
        (requestedPeriod ? ' en ' + requestedPeriod.label : '') + '. Podés probar con otro período o revisar su historial en Clientes.';
    }
  }

  if (/entrega|entregar|retiro|retirar/.test(q)) {
    // La consulta usa exactamente el conjunto que la vista Entregas considera visible.
    const deliveryRows = Array.isArray(snapshot?.deliveryItems) ? snapshot.deliveryItems : [];
    const periodRows = requestedPeriod
      ? all.filter(item => {
          const date = new Date(item.fecha);
          return !Number.isNaN(date.getTime()) && date >= requestedPeriod.start && date < requestedPeriod.end;
        })
      : deliveryRows;
    const items = pendingDelivery(periodRows);
    if (!items.length) return 'No hay entregas pendientes registradas. ¡Está todo al día!';
    const grouped = new Map();
    items.forEach(item => {
      const name = item.cliente || 'Sin nombre';
      if (!grouped.has(name)) grouped.set(name, []);
      grouped.get(name).push(item);
    });
    const lines = [...grouped.entries()].slice(0, 8).map(([name, rows]) =>
      '• ' + name + ': ' + rows.length + (rows.length === 1 ? ' artículo' : ' artículos') +
      ' · ' + rows.map(row => row.articulo).filter(Boolean).slice(0, 3).join(', ')
    );
    return 'Tenés ' + items.length + (items.length === 1 ? ' artículo pendiente de entrega' : ' artículos pendientes de entrega') +
      ' para ' + grouped.size + (grouped.size === 1 ? ' cliente' : ' clientes') + ':\n' + lines.join('\n');
  }

  if (/debe|deuda|cobrar|cobro|pendiente/.test(q) && !/entrega|entregar/.test(q)) {
    const items = unpaid(all);
    if (!items.length) return 'No hay pagos pendientes registrados. ¡Todo cobrado!';
    const grouped = new Map();
    items.forEach(item => {
      const name = item.cliente || 'Sin nombre';
      grouped.set(name, (grouped.get(name) || 0) + (Number(item.precio) || 0));
    });
    const lines = [...grouped.entries()].sort((a,b) => b[1]-a[1]).slice(0, 8)
      .map(([name, total]) => '• ' + name + ': ' + money(total));
    return 'Tenés ' + money(sum(items)) + ' pendientes de cobro, correspondientes a ' +
      grouped.size + (grouped.size === 1 ? ' cliente' : ' clientes') + ':\n' + lines.join('\n');
  }

  if (/cliente|clientes/.test(q) && !/venta|compra|debe|deuda/.test(q)) {
    if (snapshot.clientsReady === false && snapshot.clientsError) {
      return 'No pude cargar la lista de clientes. Revisá la conexión e intentá nuevamente.';
    }
    if (snapshot.clientsReady === false) return 'Estoy terminando de cargar tus clientes. Volvé a preguntarme en unos segundos.';
    return 'Tenés ' + clients.length + (clients.length === 1 ? ' cliente registrado' : ' clientes registrados') +
      '. Para consultar las compras y los saldos de una persona, preguntame por su nombre.';
  }

  const period = requestedPeriod || resolveSalesPeriod(question);
  const rows = currentWeekIntent
    ? currentWeek
    : previousWeekIntent && previousWeek.length
      ? previousWeek
      : period
        ? all.filter(item => {
            const date = new Date(item.fecha);
            return !Number.isNaN(date.getTime()) && date >= period.start && date < period.end;
          })
        : all;
  const label = period ? period.label : 'en todo el historial';
  if (/ultima|ultimas|reciente|recientes/.test(q)) {
    const latest = all.slice().sort((a,b) => new Date(b.fecha)-new Date(a.fecha)).slice(0, 5);
    return 'Estas son tus últimas operaciones:\n' + latest.map(item =>
      '• ' + (item.cliente || 'Sin nombre') + ' · ' + (item.articulo || 'Artículo') + ' · ' +
      money(item.precio) + ' · ' + dateLabel(item.fecha)
    ).join('\n');
  }
  if (/cantidad|numero|número|cuantos|cuantas/.test(q)) {
    return 'Registraste ' + rows.length + (rows.length === 1 ? ' artículo vendido' : ' artículos vendidos') +
      ' ' + label + ', por un total de ' + money(sum(rows)) + '.';
  }
  if (/cuanto|cuánto|total|factur|vendi|vendido|venta/.test(q)) {
    const pending = unpaid(rows);
    return 'Tus ventas ' + label + ': ' + money(sum(rows)) + ' en ' + rows.length +
      (rows.length === 1 ? ' artículo' : ' artículos') + '. Cobrado: ' +
      money(sum(rows.filter(item => item.pagado))) + '. Pendiente de cobro: ' + money(sum(pending)) + '.';
  }
  return 'Puedo consultar ventas, cobros pendientes, entregas y actividad de clientes. Probá preguntarme, por ejemplo: «¿Cuánto vendí este mes?» o «¿Qué entregas tengo pendientes?».';
}


export function canHandleCatalogQuestion(question) {
  const q = norm(question);
  const salesIntent = /(vendi|vendio|vendiste|venta|ventas|compro|compras|compre|factur|cobro|debe)/.test(q);
  if (salesIntent) return false;
  return /(stock|inventario|catalogo|archivadas?|publicadas?|sin publicar|disponibles?)/.test(q)
    || /prendas?/.test(q);
}

export function answerCatalogQuestion(question, items) {
  if (!Array.isArray(items)) return 'No pude interpretar el inventario disponible en este momento.';
  const q = norm(question);
  const active = items.filter(item => item.lifecycle_status === 'active');
  const archived = items.filter(item => item.lifecycle_status === 'archived');
  const available = active.filter(item => !item.sale);
  const published = active.filter(item => item.publication_status === 'published');
  const unpublished = active.filter(item => item.publication_status === 'unpublished');
  const money = value => currency.format(Number(value) || 0);
  const cleanQuestion = String(question || '').replace(/[?!.]+$/g, '').trim();
  const clientMatch = cleanQuestion.match(/(?:de|para|cliente|tiene|tienen|asignadas? a)\s+["“]?([^?.,]+)["”]?\s*$/i);
  if (clientMatch && /cliente|prenda|prendas|stock|inventario|tiene|tienen/.test(q)) {
    const wanted = norm(clientMatch[1]);
    const rows = items.filter(item => norm(item.sale && item.sale.cliente) === wanted);
    if (!rows.length) return 'No encontré prendas asignadas a "' + clientMatch[1].trim() + '".';
    return 'Prendas de ' + clientMatch[1].trim() + ':\n' + rows.slice(0, 10).map(item =>
      '• ' + item.article + ' · ' + money(item.price) + ' · ' +
      (item.sale && item.sale.entregado ? 'Entregada' : 'Pendiente de entrega') +
      ' · ' + (item.sale && item.sale.pagado ? 'Abonada' : 'Pendiente de cobro')
    ).join('\n');
  }
  if (/archivad/.test(q)) {
    return archived.length
      ? 'Tenés ' + archived.length + ' prendas archivadas: ' + archived.slice(0, 8).map(item => item.article).join(', ') + '.'
      : 'No tenés prendas archivadas.';
  }
  if (/publicad/.test(q) && !/sin publicar|no publicad/.test(q)) {
    return 'Tenés ' + published.length + ' prendas activas marcadas como publicadas.';
  }
  if (/sin publicar|no publicad/.test(q)) {
    return 'Tenés ' + unpublished.length + ' prendas activas sin publicar.';
  }
  if (/disponible|stock|inventario|cuant|cantidad|cuantas|cuantos/.test(q)) {
    return 'En Stock tenés ' + available.length + (available.length === 1 ? ' prenda disponible de ' : ' prendas disponibles de ') + active.length +
      ' activas. Además, hay ' + published.length + ' publicadas, ' + unpublished.length +
      ' sin publicar y ' + archived.length + ' archivadas.';
  }
  const lines = active.slice(0, 8).map(item =>
    '• ' + item.article + ' · ' + money(item.price) + ' · ' +
    (item.sale ? 'Asignada a ' + item.sale.cliente : 'Disponible') + ' · ' +
    (item.publication_status === 'published' ? 'Publicada' : 'Sin publicar')
  );
  return active.length
    ? 'Tu Stock tiene ' + active.length + ' prendas activas:\n' + lines.join('\n')
    : 'Todavía no tenés prendas activas en Stock.';
}
