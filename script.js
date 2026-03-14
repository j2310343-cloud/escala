import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js";
import { getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot, setDoc, getDocs } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD3rs_Wr_Oa7x0ld040T3nfdkpUcQf_ouk",
  authDomain: "feriado-6b1c6.firebaseapp.com",
  projectId: "feriado-6b1c6",
  storageBucket: "feriado-6b1c6.firebasestorage.app",
  messagingSenderId: "763946120522",
  appId: "1:763946120522:web:0c1621338cc06161e5bdb3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const colCadastro = collection(db, "cadastro_funcionarios");
const colQuadro = collection(db, "quadro_escala");
const docConfig = doc(db, "config", "geral");

let cacheCadastro = [];

// HIERARQUIA DE SETORES
function getPesoSetor(setor) {
    const s = setor.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    if (s === "secretaria") return 1;
    if (s === "operacional") return 2;
    if (s === "restaurante") return 3;
    if (s === "portaria") return 4;
    return 5;
}

// SINCRONIZAÇÃO EM TEMPO REAL
onSnapshot(colCadastro, (snapshot) => {
    cacheCadastro = [];
    snapshot.forEach(doc => cacheCadastro.push({ id: doc.id, ...doc.data() }));
    atualizarUI_Cadastro();
});

onSnapshot(colQuadro, (snapshot) => {
    const listaEscala = [];
    snapshot.forEach(doc => listaEscala.push({ id: doc.id, ...doc.data() }));
    listaEscala.sort((a, b) => {
        const pesoA = getPesoSetor(a.setor);
        const pesoB = getPesoSetor(b.setor);
        if (pesoA !== pesoB) return pesoA - pesoB;
        return a.nome.localeCompare(b.nome);
    });
    renderizarUI_Quadro(listaEscala);
});

onSnapshot(docConfig, (snapshot) => {
    if (snapshot.exists()) {
        const data = snapshot.data().dataEscala;
        document.getElementById('exibicaoData').textContent = data;
        document.getElementById('inputDataEscala').value = data;
    }
});

// AÇÕES
window.salvarNoCadastro = async () => {
    const nome = document.getElementById('cadNome').value.trim();
    const setor = document.getElementById('cadSetor').value.trim();
    if (!nome || !setor) return alert("Preencha tudo!");
    await addDoc(colCadastro, { nome, setor });
    document.getElementById('cadNome').value = "";
    document.getElementById('cadSetor').value = "";
};

window.adicionarAoQuadro = async () => {
    const nomeSelecionado = document.getElementById('selectFuncionario').value;
    if (!nomeSelecionado) return alert("Selecione um funcionário!");
    const func = cacheCadastro.find(f => f.nome === nomeSelecionado);
    await addDoc(colQuadro, { nome: func.nome, setor: func.setor });
};

window.removerDoQuadro = async (id) => {
    if (document.getElementById('adminPass').value !== "1234") return alert("Senha!");
    await deleteDoc(doc(db, "quadro_escala", id));
};

window.removerDoCadastro = async (id) => {
    if (document.getElementById('adminPass').value !== "1234") return alert("Senha!");
    if (confirm("Excluir cadastro permanente?")) await deleteDoc(doc(db, "cadastro_funcionarios", id));
};

window.salvarDataFirebase = async () => {
    const valor = document.getElementById('inputDataEscala').value;
    await setDoc(docConfig, { dataEscala: valor });
};

window.limparQuadro = async () => {
    if (document.getElementById('adminPass').value !== "1234") return alert("Senha!");
    if (confirm("Limpar todo o quadro?")) {
        const querySnapshot = await getDocs(colQuadro);
        querySnapshot.forEach(async (d) => await deleteDoc(doc(db, "quadro_escala", d.id)));
    }
};

function atualizarUI_Cadastro() {
    const select = document.getElementById('selectFuncionario');
    const listaEdicao = document.getElementById('listaGerenciarCadastro');
    select.innerHTML = '<option value="">-- Escolha um nome --</option>';
    listaEdicao.innerHTML = "";
    cacheCadastro.sort((a,b) => a.nome.localeCompare(b.nome)).forEach(f => {
        const opt = document.createElement('option');
        opt.value = f.nome;
        opt.textContent = `${f.nome} (${f.setor})`;
        select.appendChild(opt);
        const item = document.createElement('div');
        item.className = 'item-cadastro';
        item.innerHTML = `<span>${f.nome}</span><button class="btn-del-cadastro" onclick="window.removerDoCadastro('${f.id}')">Sair</button>`;
        listaEdicao.appendChild(item);
    });
}

function renderizarUI_Quadro(lista) {
    const container = document.getElementById('containerPostIts');
    const listaFreq = document.getElementById('listaFrequencia');
    container.innerHTML = "";
    listaFreq.innerHTML = "";
    const contagem = {};
    lista.forEach(item => {
        const div = document.createElement('div');
        div.className = 'post-it';
        div.innerHTML = `<h3>${item.nome}</h3><span class="label-setor">${item.setor}</span>`;
        div.onclick = () => window.removerDoQuadro(item.id);
        container.appendChild(div);
        contagem[item.nome] = (contagem[item.nome] || 0) + 1;
    });
    Object.keys(contagem).sort().forEach(nome => {
        const row = document.createElement('div');
        row.className = 'freq-row';
        row.innerHTML = `<span>${nome}</span> <span class="freq-badge">${contagem[nome]}</span>`;
        listaFreq.appendChild(row);
    });
}

// DOWNLOAD COM LOGO LOCAL
document.getElementById('btnDownload').addEventListener('click', () => {
    const dataTxt = document.getElementById('inputDataEscala').value || 'Escala';
    html2canvas(document.getElementById('quadro'), { 
        scale: 2, 
        backgroundColor: "#94a3b8",
        logging: true,
        allowTaint: true,
        useCORS: true 
    }).then(canvas => {
        const link = document.createElement('a');
        link.download = `Escala_AABB_${dataTxt}.jpg`;
        link.href = canvas.toDataURL("image/jpeg", 0.9);
        link.click();
    });
});