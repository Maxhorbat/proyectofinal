let salaActual = null;

function cambiarVista(vista) {
    document.querySelectorAll('.vista').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    
    document.getElementById(`vista-${vista}`).classList.add('active');
    event.target.classList.add('active');
    
    if(vista === 'admin') cargarSalasAdmin();
}

async function crearSala() {
    const numeroSala = document.getElementById('inputNuevaSala').value.trim();
    if(!numeroSala) return alert("Ingresa un número de sala");

    const { data, error } = await db_supabase.from('TablaSala').insert([{ numeroSala }]);
    if(error) alert("Error al crear sala");
    else {
        alert("Sala creada con éxito");
        document.getElementById('inputNuevaSala').value = "";
        cargarSalasAdmin();
    }
}

async function cargarSalasAdmin() {
    const { data } = await db_supabase.from('TablaSala').select('*');
    const select = document.getElementById('selectSalaAdmin');
    select.innerHTML = '<option value="">-- Seleccionar Sala --</option>';
    data.forEach(sala => {
        select.innerHTML += `<option value="${sala.numeroSala}">${sala.numeroSala}</option>`;
    });
}

async function buscarSala(usuario) {
    const input = document.getElementById(`buscarSala${usuario}`).value.trim();
    const { data } = await db_supabase.from('TablaSala').select('*').eq('numeroSala', input);
    
    if(data.length > 0) {
        salaActual = input;
        document.getElementById(`formUser${usuario}`).style.display = 'block';
        alert(`¡Se encontró la sala ${input}! Ya puedes mandar datos.`);
    } else {
        alert("No se encontró la sala. Pide al Admin que la cree.");
    }
}

async function enviarDato(usuario) {
    if(!salaActual) return alert("Primero busca una sala");
    
    const valor = document.getElementById(`valor${usuario}`).value.trim();
    if(!valor) return alert("Ingresa un valor");

    const { error } = await db_supabase.from('ValoresOperables').insert([
        { numeroSala: salaActual, valor: valor, jugador: usuario }
    ]);

    if(!error) {
        alert(`Datos enviados por Usuario ${usuario}`);
        document.getElementById(`valor${usuario}`).value = "";
    }
}

db_supabase
  .channel('tabla-valores')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ValoresOperables' }, async (payload) => {
      
      const salaInsertada = payload.new.numeroSala;
      
      const selectAdmin = document.getElementById('selectSalaAdmin');
      if(selectAdmin.value === salaInsertada) {
          cargarResultados();
      }
  })
  .subscribe();

async function cargarResultados() {
    const sala = document.getElementById('selectSalaAdmin').value;
    if(!sala) return;

    const { data } = await db_supabase
        .from('ValoresOperables')
        .select('*')
        .eq('numeroSala', sala)
        .order('id', { ascending: false })
        .limit(2);

    const resultadoDiv = document.getElementById('resultadoAdmin');

    if(data.length < 2) {
        resultadoDiv.innerText = `Esperando al Usuario ${data.length === 0 ? 'A' : 'B'}...`;
        return;
    }

    const userA = data.find(d => d.jugador === 'A');
    const userB = data.find(d => d.jugador === 'B');
    
    if(!userA || !userB) {
        resultadoDiv.innerText = "Falta un jugador. Se necesitan datos de A y B.";
        return;
    }

    const valA = userA.valor;
    const valB = userB.valor;
    let mensajeFinal = "";
    let sumaBase = 0;

    if(!isNaN(valA) && !isNaN(valB)) {
        // Son números (Tarea 4 y 5)
        const numA = parseFloat(valA);
        const numB = parseFloat(valB);
        sumaBase = numA + numB;
        const promedio = sumaBase / 2;
        const mayor = Math.max(numA, numB);

        mensajeFinal = `SUMA BASE: ${sumaBase}\n\n`;
        mensajeFinal += `TAREA 4 (Promedio): El promedio es ${promedio}\n`;
        mensajeFinal += `TAREA 5 (Mayor): El número mayor es ${mayor}`;
    } 
    else if ((valA.toLowerCase() === 'piedra' || valA.toLowerCase() === 'papel' || valA.toLowerCase() === 'tijera') && 
             (valB.toLowerCase() === 'piedra' || valB.toLowerCase() === 'papel' || valB.toLowerCase() === 'tijera')) {
        // Es Piedra, Papel o Tijera (Tarea 7)
        const ganador = calcularGanadorRPS(valA.toLowerCase(), valB.toLowerCase());
        mensajeFinal = `TAREA 7 (Piedra/Papel/Tijera):\nUsuario A: ${valA} | Usuario B: ${valB}\n\n¡${ganador}!`;
    }
    else {
        mensajeFinal = `TAREA 6 (Producto):\nEl precio del producto ${valA} es de S/. ${valB}`;
    }

    resultadoDiv.innerText = mensajeFinal;
    resultadoDiv.style.whiteSpace = 'pre-wrap'; 
}

function calcularGanadorRPS(a, b) {
    if (a === b) return "Empate";
    if (
        (a === 'piedra' && b === 'tijera') ||
        (a === 'papel' && b === 'piedra') ||
        (a === 'tijera' && b === 'papel')
    ) {
        return "Gana el Usuario A";
    }
    return "Gana el Usuario B";
}

cargarSalasAdmin();