const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
const dateLabel = value => value ? new Date(value).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' }) : 'sin fecha';
const norm = value => String(value || '').toLocaleLowerCase('es-AR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();


function resolveSalesPeriod(question, referenceDate = new Date()) {
  const q = norm(question);
  const now = new Date(referenceDate);
  const monday = date => {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
    result.setHours(0, 0, 0, 0);
    return result;
  };
  const range = (start, end, label) => ({ start, end, label });
  const monthNames = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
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
  const weekNumber = q.match(/semana\s+(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+de\s+(\d{4}))?/);
  if (weekNumber) {
    const monthName = weekNumber[2] === 'setiembre' ? 'septiembre' : weekNumber[2];
    const month = monthNames.indexOf(monthName);
    const year = Number(weekNumber[3]) || now.getFullYear();
    const start = monday(new Date(year, month, 1));
    start.setDate(start.getDate() + (Number(weekNumber[1]) - 1) * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return range(start, end, 'la semana ' + weekNumber[1] + ' de ' + monthName);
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
    const end = monday(now);
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    return range(start, end, 'la semana pasada');
  }
  if (/esta semana|semana actual|semanal/.test(q)) {
    const start = monday(now);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return range(start, end, 'esta semana');
  }
  return null;
}

export function canHandleBusinessQuestion(question) {
  const q = norm(question);
  return /(cuant|cuanto|cuanta|cuantos|cuantas|total|factur|vendi|vendido|debe|deben|deuda|cobrar|cobro|pendiente|entregas? pendientes|que entregas|ultimas ventas|ultimos movimientos|clientes registrados|que clientes|lista de clientes|historial de|compras? de|ultima compra|compro|le vendi|ventas? (esta semana|este mes|recientes|ultimas|de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)|en (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)|la semana pasada|semana pasada)|stock|inventario|prendas?|catalogo|archivadas?|publicadas?|sin publicar|disponibles?)/.test(q);
}

export function answerBusinessQuestion(question, snapshot) {
  if (snapshot?.error) return 'No pude acceder a los datos del negocio en este momento. Revisá tu conexión e intentá nuevamente.';
  if (!snapshot?.ready) return 'Estoy terminando de cargar la información de tu tienda. Volvé a preguntarme en unos segundos.';
  const q = norm(question);
  const all = Array.isArray(snapshot?.sales) ? snapshot.sales : [];
  const currentWeek = Array.isArray(snapshot?.currentWeekSales) ? snapshot.currentWeekSales : [];
  const clients = Array.isArray(snapshot?.clients) ? snapshot.clients : [];
  const money = value => currency.format(Number(value) || 0);
  const sum = items => items.reduce((total, item) => total + (Number(item.precio) || 0), 0);
  const unpaid = items => items.filter(item => !item.pagado);
  const pendingDelivery = items => items.filter(item => !item.entregado);

  const requestedPeriod = resolveSalesPeriod(question);

  const cleanQuestion = String(question || '').replace(/[?!.]+$/g, '').trim();
  const clientMatch = cleanQuestion.match(/(?:historial|compras?|ventas?|cliente|de|para)\s+(?:de\s+)?["“]?([^?.,]+)["”]?\s*$/i) ||
    cleanQuestion.match(/(?:debe|compr[oó]|vendió|vendio|le vend[ií])\s+(?:a\s+)?["“]?([^?.,]+)["”]?\s*$/i);
  if (clientMatch && !requestedPeriod) {
    const wanted = norm(clientMatch[1]);
    const rows = all.filter(item => norm(item.cliente) === wanted);
    if (rows.length) {
      const pending = unpaid(rows);
      const pendingDeliveryRows = rows.filter(item => !item.entregado);
      const latest = rows.slice().sort((a,b) => new Date(b.fecha)-new Date(a.fecha));
      const history = latest.slice(0, 5).map(item =>
        '• ' + (item.articulo || 'Artículo') + ' · ' + money(item.precio) + ' · ' +
        (item.pagado ? 'Abonado' : 'Debe') + ' · ' + (item.entregado ? 'Entregado' : 'Pendiente de entrega') +
        ' · ' + dateLabel(item.fecha)
      );
      return clientMatch[1].trim() + ': ' + rows.length + (rows.length === 1 ? ' artículo vendido' : ' artículos vendidos') +
        ' por ' + money(sum(rows)) + '. Cobrado: ' + money(sum(rows.filter(item => item.pagado))) +
        '. Pendiente de cobro: ' + money(sum(pending)) +
        '. Pendiente de entrega: ' + pendingDeliveryRows.length + '.' +
        ' Última operación: ' + dateLabel(latest[0].fecha) + '.\\nHistorial reciente:\\n' + history.join('\\n');
    }
    return 'No encontré ventas de "' + clientMatch[1].trim() + '". Revisá el nombre o consultá la sección Clientes.';
  }

  if (/entrega|entregar|retiro|retirar/.test(q)) {
    const items = pendingDelivery(all);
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
  const rows = period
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
  if (/cuant|cantidad|numero|número/.test(q)) {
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
