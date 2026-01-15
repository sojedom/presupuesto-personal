// =======================
// VARIABLES GLOBALES
// =======================
let registros = JSON.parse(localStorage.getItem("registros")) || [];
let deuda = JSON.parse(localStorage.getItem("deuda")) || null;

let chartFinanzas = null;
let chartAhorro = null;

// =======================
// ELEMENTOS DEL DOM
// =======================
const tipoEl = document.getElementById("tipo");
const montoEl = document.getElementById("monto");
const fechaEl = document.getElementById("fecha");
const descripcionEl = document.getElementById("descripcion");
const ahorroPorcentaje = document.getElementById("ahorroPorcentaje");

const totalIngresos = document.getElementById("totalIngresos");
const totalGastos = document.getElementById("totalGastos");
const totalAhorro = document.getElementById("totalAhorro");
const totalDeuda = document.getElementById("totalDeuda");

const deudaDesc = document.getElementById("deudaDesc");
const deudaTotal = document.getElementById("deudaTotal");
const deudaSaldo = document.getElementById("deudaSaldo");
const deudaMonto = document.getElementById("deudaMonto");
const deudaFecha = document.getElementById("deudaFecha");

const btnGuardar = document.getElementById("btnGuardar");
const btnBuscar = document.getElementById("btnBuscar");
const btnExportar = document.getElementById("btnExportar");
const btnBorrarTodo = document.getElementById("btnBorrarTodo");
const btnGuardarDeuda = document.getElementById("btnGuardarDeuda");
const btnPagarDeuda = document.getElementById("btnPagarDeuda");

const tabla = document.getElementById("tabla");
const filtroInicio = document.getElementById("filtroInicio");
const filtroFin = document.getElementById("filtroFin");

// =======================
// EVENTOS
// =======================
document.addEventListener("DOMContentLoaded", () => {
  if (btnGuardar) btnGuardar.onclick = agregarRegistro;
  if (btnBuscar) btnBuscar.onclick = aplicarFiltro;
  if (btnExportar) btnExportar.onclick = exportarExcel;
  if (btnBorrarTodo) btnBorrarTodo.onclick = borrarTodo;
  if (btnGuardarDeuda) btnGuardarDeuda.onclick = guardarDeuda;
  if (btnPagarDeuda) btnPagarDeuda.onclick = pagarDeuda;

  render();
});

// =======================
// GUARDAR EN LOCALSTORAGE
// =======================
function guardarTodo() {
  localStorage.setItem("registros", JSON.stringify(registros));
  localStorage.setItem("deuda", JSON.stringify(deuda));
  render();
}

// =======================
// AGREGAR REGISTRO
// =======================
function agregarRegistro() {
  const tipo = tipoEl.value;
  const monto = Number(montoEl.value);
  const fecha = fechaEl.value;
  const desc = descripcionEl.value;
  const pct = Number(ahorroPorcentaje.value || 0);

  if (!monto || !fecha || !desc) {
    alert("Complete todos los campos");
    return;
  }

  const ahorro = tipo === "ingreso" ? monto * pct / 100 : 0;

  registros.push({ tipo, monto, fecha, desc, ahorro });

  // Limpiar inputs
  montoEl.value = "";
  fechaEl.value = "";
  descripcionEl.value = "";
  ahorroPorcentaje.value = "";

  guardarTodo();
}

// =======================
// DEUDA
// =======================
function guardarDeuda() {
  const desc = deudaDesc.value;
  const total = Number(deudaTotal.value);

  if (!desc || !total) {
    alert("Ingrese descripción y monto total");
    return;
  }

  deuda = {
    descripcion: desc,
    total,
    saldo: total
  };

  deudaDesc.value = "";
  deudaTotal.value = "";
  deudaSaldo.value = formatoQ(deuda.saldo);

  guardarTodo();
}

function pagarDeuda() {
  if (!deuda) {
    alert("Primero registre una deuda");
    return;
  }

  const pago = Number(deudaMonto.value);
  const fecha = deudaFecha.value;

  if (!pago || !fecha) {
    alert("Ingrese monto y fecha del pago");
    return;
  }

  if (pago > deuda.saldo) {
    alert("El pago no puede ser mayor al saldo pendiente");
    return;
  }

  deuda.saldo -= pago;

  registros.push({
    tipo: "deuda",
    monto: pago,
    fecha,
    desc: `Pago deuda: ${deuda.descripcion}`,
    ahorro: 0
  });

  // Limpiar inputs
  deudaMonto.value = "";
  deudaFecha.value = "";
  deudaSaldo.value = formatoQ(deuda.saldo);

  guardarTodo();
}

// =======================
// RENDER
// =======================
function render(lista = registros) {
  if (!tabla) return;

  tabla.innerHTML = "";

  let ing = 0, gas = 0, aho = 0;

  lista.forEach((r, i) => {
    if (r.tipo === "ingreso") ing += r.monto;
    if (r.tipo === "gasto" || r.tipo === "deuda") gas += r.monto;
    aho += r.ahorro ? r.ahorro : 0;

    tabla.innerHTML += `
      <tr>
        <td>${r.fecha}</td>
        <td>${r.tipo}</td>
        <td>${r.desc}</td>
        <td>${formatoQ(r.monto)}</td>
        <td>${r.ahorro ? formatoQ(r.ahorro) : "-"}</td>
        <td><button onclick="borrarRegistro(${i})">🗑</button></td>
      </tr>
    `;
  });

  totalIngresos.textContent = formatoQ(ing);
  totalGastos.textContent = formatoQ(gas);
  totalAhorro.textContent = formatoQ(aho);
  totalDeuda.textContent = deuda ? formatoQ(deuda.saldo) : "Q 0.00";
  if (deudaSaldo) deudaSaldo.value = deuda ? formatoQ(deuda.saldo) : "";

  graficos(ing, gas, aho, deuda ? deuda.saldo : 0);
}

// =======================
// BORRAR
// =======================
function borrarRegistro(i) {
  registros.splice(i, 1);
  guardarTodo();
}

function borrarTodo() {
  registros = [];
  deuda = null;

  // Limpiar inputs
  if (deudaSaldo) deudaSaldo.value = "";
  if (deudaTotal) deudaTotal.value = "";
  if (deudaMonto) deudaMonto.value = "";
  if (deudaFecha) deudaFecha.value = "";
  if (deudaDesc) deudaDesc.value = "";

  if (tipoEl) tipoEl.value = "ingreso";
  if (montoEl) montoEl.value = "";
  if (fechaEl) fechaEl.value = "";
  if (descripcionEl) descripcionEl.value = "";
  if (ahorroPorcentaje) ahorroPorcentaje.value = "";

  // Actualizar tabla y gráficos
  render();
  graficos(0, 0, 0, 0);
}

// =======================
// FILTRO / BUSCAR
// =======================
function aplicarFiltro() {
  const inicio = filtroInicio.value;
  const fin = filtroFin.value;

  if (!inicio || !fin) {
    alert("Seleccione un rango de fechas");
    return;
  }

  const filtrados = registros.filter(r => r.fecha >= inicio && r.fecha <= fin);

  if (filtrados.length === 0) {
    alert("No hay registros en ese rango");
    return;
  }

  abrirVentanaResultados(filtrados, inicio, fin);
}

// =======================
// EXPORTAR CSV
// =======================
function exportarExcel() {
  let csv = "Fecha,Tipo,Descripcion,Monto,Ahorro\n";
  registros.forEach(r => {
    csv += `${r.fecha},${r.tipo},${r.desc},${r.monto},${r.ahorro}\n`;
  });

  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv]));
  a.download = "presupuesto.csv";
  a.click();
}

// =======================
// GRAFICOS CHART.JS
// =======================
function graficos(ingresos = 0, gastos = 0, ahorro = 0, deudaSaldo = 0) {
  const ctxFinanzas = document.getElementById('graficoFinanzas');
  const ctxAhorro = document.getElementById('graficoAhorro');

  if (!ctxFinanzas || !ctxAhorro) return;

  if (chartFinanzas) chartFinanzas.destroy();
  if (chartAhorro) chartAhorro.destroy();

  chartFinanzas = new Chart(ctxFinanzas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: ['Ingresos', 'Gastos'],
      datasets: [{
        label: 'Q',
        data: [ingresos, gastos],
        backgroundColor: ['#1a237e', '#c62828'],
        borderRadius: 6,
        barThickness: 50
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1000, easing: 'easeOutQuart' },
      scales: { y: { beginAtZero: true, ticks: { callback: v => 'Q ' + v.toLocaleString() } } },
      plugins: { legend: { display: false } }
    }
  });

  chartAhorro = new Chart(ctxAhorro.getContext('2d'), {
    type: 'bar',
    data: {
      labels: ['Ahorro', 'Deuda'],
      datasets: [{
        label: 'Q',
        data: [ahorro, deudaSaldo],
        backgroundColor: ['#2e7d32', '#4a148c'],
        borderRadius: 6,
        barThickness: 50
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1000, easing: 'easeOutQuart' },
      scales: { y: { beginAtZero: true, ticks: { callback: v => 'Q ' + v.toLocaleString() } } },
      plugins: { legend: { display: false } }
    }
  });
}

// =======================
// FORMATO MONEDA
// =======================
function formatoQ(valor) {
  return "Q " + Number(valor).toLocaleString("es-GT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// =======================
// REPORTE POR FECHAS
// =======================
function abrirVentanaResultados(lista, inicio, fin) {
  const win = window.open("", "_blank");

  let html = `
    <html>
    <head>
      <title>Reporte por Fechas</title>
      <style>
        body { font-family: Arial,sans-serif; background: #f4f6f9; padding: 20px; }
        h2 { text-align: center; color: #0a2a43; }
        table { width:100%; border-collapse: collapse; margin-top:20px; background:white; }
        th, td { padding:10px; border-bottom:1px solid #ddd; text-align:left; }
        th { background:#eef2f5; }
        tr:hover { background:#f0f6ff; }
      </style>
    </head>
    <body>
      <h2>Reporte del ${inicio} al ${fin}</h2>
      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Tipo</th>
            <th>Descripción</th>
            <th>Monto</th>
            <th>Ahorro</th>
          </tr>
        </thead>
        <tbody>
  `;

  lista.forEach(r => {
    html += `
      <tr>
        <td>${r.fecha}</td>
        <td>${r.tipo}</td>
        <td>${r.desc}</td>
        <td>${formatoQ(r.monto)}</td>
        <td>${r.ahorro ? formatoQ(r.ahorro) : "-"}</td>
      </tr>
    `;
  });

  html += `
        </tbody>
      </table>
    </body>
    </html>
  `;

  win.document.write(html);
  win.document.close();
}
