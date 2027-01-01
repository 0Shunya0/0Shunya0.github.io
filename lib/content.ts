// Every fact on the site lives here. Update this file, not the components.

export const LINKS = {
  email: "karthikeyamachiraju005@gmail.com",
  github: "https://github.com/0Shunya0",
  linkedin: "https://www.linkedin.com/in/karthikeya-machiraju-870411284/",
  orcid: "https://orcid.org/0009-0007-4526-3102",
  cv: "/Karthikeya_Machiraju_CV.pdf",
}

export const ME = "K. Machiraju"

export const SCHWINGER = {
  finding: "Can a quantum circuit reach the ground state of a gauge theory?",
  text: "The two-flavor Schwinger model is quantum electrodynamics in one dimension, and a standard testbed for confinement. We took a variational quantum circuit from 2 to 6 lattice sites and studied what holds it back: what the circuit can express, how symmetry helps, and how noise hurts.",
  note: "I'm now rebuilding this study against exact diagonalization and DMRG. Expect the numbers in the posted version to change.",
  title:
    "Disentangling Expressibility, Symmetry Protection, and Hardware Noise in Variational Quantum Simulation of the Two-Flavor Schwinger Model",
  authors: "K. Machiraju, K. Sujith, K. Bhowmick",
  status: "arXiv 2609.30496, being revised",
  bibtex: `@misc{machiraju2026schwinger,
  title         = {Disentangling Expressibility, Symmetry Protection, and Hardware Noise in Variational Quantum Simulation of the Two-Flavor {Schwinger} Model},
  author        = {Machiraju, Karthikeya and Sujith, Krishna and Bhowmick, Kaustav},
  year          = {2026},
  eprint        = {2609.30496},
  archivePrefix = {arXiv},
  primaryClass  = {quant-ph}
}`,
  links: [{ label: "Read on arXiv", href: "https://arxiv.org/abs/2609.30496", event: "arxiv-schwinger" }],
}

export const CRYSTAL = {
  finding: "Interactions protect one time crystal and weaken another",
  text: "Under a periodic drive, stronger interactions protect time-crystal order against dephasing. Under random multipolar drives they do the opposite: doubling the coupling cuts the coherence time to between 0.37 and 0.54 of what it was. Geometry counts too: at equal total coupling, a grid of 16 spins outlives a ring by a factor of 2.78.",
  title: "Interactions Protect Periodically Driven Time Crystals Against Dephasing but Destabilise Multipolar-Driven Order",
  authors: "K. Machiraju, K. Bhowmick",
  status: "arXiv 2609.33574, being revised",
  bibtex: `@misc{machiraju2026timecrystals,
  title         = {Interactions Protect Periodically Driven Time Crystals Against Dephasing but Destabilise Multipolar-Driven Order},
  author        = {Machiraju, Karthikeya and Bhowmick, Kaustav},
  year          = {2026},
  eprint        = {2609.33574},
  archivePrefix = {arXiv},
  primaryClass  = {quant-ph}
}`,
  links: [{ label: "Read on arXiv", href: "https://arxiv.org/abs/2609.33574", event: "arxiv-time-crystal" }],
}

export const MORE_PAPERS = [
  {
    finding: "Most of the quantum generative gain is rebalancing",
    text: "Across 15 seeds and six test cells, a quantum generator beats SMOTE in exactly one: 1% scarcity on HTRU2, by 3.0 points of F1.",
    title:
      "Where Does Quantum Generative Augmentation Help? Decomposing Rebalancing, Diversity, and Learning in Imbalanced Classification",
    authors: "K. Machiraju, K. Venkatesh, G. Rao M, N. P. Shetty, G. Srinivasa",
    status: "Revised manuscript under review, Quantum Machine Intelligence",
  },
  {
    finding: "High fidelity can hide lost entanglement",
    text: "Under 1/f noise, holonomic photonic gates keep a fidelity near 0.997 while concurrence falls to 0.49.",
    title: "Robustness Against Disorder of Holonomic Quantum Gates in Photonic Waveguide Architectures",
    authors: "A. K. Dwivedi, K. Machiraju, K. Bhowmick",
    status: "Under review, Quantum Information Processing",
  },
  {
    finding: "A closed form for photon blockade",
    text: "An interference optimum that gives g\u00b2(0) = 4.3 \u00d7 10\u207b\u2075 at U/\u03ba = 0.1, and a silicon nitride design that survives \u00b15% geometric variance.",
    title: "Closed-Form Interference Optimum and Parametric Realization of Photon Blockade in Weakly Nonlinear Si\u2083N\u2084 Cavities",
    authors: "K. Sujith, K. Machiraju, K. Bhowmick",
    status: "Virtual poster, Frontiers in Optics + Laser Science 2026",
  },
  {
    finding: "Where photonic crystal links lose light",
    text: "Five loss channels and a closed-form dynamic model. At 50 Gb/s and +20 dBm, polymer links fail where glass runs error-free.",
    title:
      "Bulk Optical Loss Mechanisms and Dynamic Signal Distortion in Polymer and Glass Photonic Crystal Waveguides for Co-Packaged Optics",
    authors: "K. Sujith, K. Machiraju, K. Bhowmick",
    status: "Virtual poster, Frontiers in Optics + Laser Science 2026",
  },
]

export const QUESTIONS = [
  "How do strings break and systems thermalize in real time, where classical methods run out?",
  "When do interactions protect order in a driven system, and when do they destroy it?",
  "What does it take to get from the Schwinger model to non-Abelian gauge theories on hardware?",
  "Can an optimizer or an error-correction decoder work the way a physical system relaxes, using only simple local rules?",
]

export const WORK = [
  {
    where: "Photonics and Quantum Technology Lab, PES University",
    role: "Undergraduate research assistant with Dr. Kaustav Bhowmick",
    when: "Jan 2025 to now",
    text: "Gauge theory simulation, driven spin systems and photonics, on a project funded by IISc QuRP. Every paper above except the quantum generative one came out of this lab.",
  },
  {
    where: "Bloq Quantum",
    role: "Quantum researcher (intern)",
    when: "Jul 2026 to now",
    text: "A quantum software startup, where I work on tensor networks, quantum optimization and the company's SDK.",
    points: [
      "Noise_SIM: a matrix-product-state simulator for noisy circuits, checked against Qiskit Aer and exact density matrices.",
      "QW-MTS: a tabu search seeded by a quantum walk, for low-autocorrelation binary sequences. Also a proof of concept for minimum Birkhoff decomposition.",
      "A circuit-analysis pass for the Bloq SDK, and tracing where VQE and QAOA results drift from the exact answer.",
      "Quantum kernels for time-series forecasting, benchmarked against classical baselines.",
    ],
    link: { label: "Simulator code", href: "https://github.com/0Shunya0/Noise_SIM", event: "code-noise-sim" },
  },
  {
    where: "Teaching, PES University",
    role: "Assistant for two courses, and a one-month course of my own",
    when: "Aug 2025 to Sep 2026",
    text: "Lab notebooks, notes and lectures for Quantum Entanglement & Quantum Computing and Quantum Transport & Logic Gates, plus an introductory quantum computing course for PESU I/O.",
    link: { label: "Course notes", href: "/teaching", event: "teaching" },
  },
  {
    where: "Q-Forest, PES University",
    role: "Head of the quantum computing club",
    when: "May 2024 to Jun 2026",
    text: "Bootcamps, hackathons, arXiv reading groups and yearly symposia for a club of more than 100 people.",
  },
]

export const BACKGROUND = [
  {
    name: "Degree",
    text: "B.Tech. in Computer Science (AI/ML) at PES University, Bengaluru, 2023 to 2027, with a specialization in next generation integrated circuits.",
  },
  {
    name: "Methods",
    text: "Exact diagonalization, quantum trajectories, TEBD and matrix product states, variational algorithms, Lindblad and Kraus noise models, runs on IBM Quantum hardware.",
  },
  { name: "Tools", text: "Python, Qiskit, Cirq, PennyLane, QuTiP, TeNPy, C++, LaTeX." },
  { name: "Recognition", text: "IBM Qiskit Advocate (2025). Finalist team lead, Novo Nordisk GBS Hackathon 2026." },
]

export const RESEARCH = {
  lede: "I work on gauge theories and driven many-body systems. What pulls me in is real time: how strings break, how systems thermalize, and when interactions protect order.",
  crystal: {
    question: "Does stronger interaction always make a time crystal live longer?",
    points: [
      { name: "What was open", text: "Real devices lose phase coherence, and chains and grids were usually compared without separating the strength of the coupling from the shape of the lattice." },
      { name: "What I did", text: "Exact quantum dynamics of a disordered kicked Ising model with 12 and 16 spins, imperfect pulses and dephasing, under a periodic drive and under random multipolar drives." },
      { name: "What came out", text: "It depends on the drive. Under a periodic drive, stronger coupling protects the order. Under multipolar drives, doubling it on a 16-spin ring cuts the coherence time to between 0.37 and 0.54 of what it was. At equal total coupling, a grid outlives a ring 2.78 times." },
      { name: "What is still open", text: "The reason for the grid's extra gain, and how any of this scales to larger systems." },
    ],
  },
  bring: [
    "Simulations built end to end: the Hamiltonian, the circuit, the noise model.",
    "Exact diagonalization, quantum trajectories, TEBD and matrix product states, and experiments on IBM Quantum hardware.",
    "A habit of checking results until they hold up, even when that makes the claim smaller.",
    "Teaching: lab notebooks, lecture notes, and a one-month course I designed myself.",
  ],
  next: [
    "My Schwinger work is about ground states. The next step is to follow string breaking in the two-flavor model in real time, compare the flavor-symmetric and flavor-broken cases, and work out which of them a trapped-ion simulator could reach.",
    "After that: whether the SU(2) flavor symmetry changes how the model thermalizes, and, further out, finite density, where the sign problem stops classical Monte Carlo.",
  ],
  side: "I like algorithms that borrow from physics. At Bloq Quantum I work on a tabu search seeded by a quantum walk. In my own time I think about error-correction decoders in which errors settle through simple local rules, the way a physical system relaxes. That one is still an idea I am testing, not a result.",
  desk: [
    { title: "Griffiths, Quantum Mechanics", by: "David J. Griffiths", about: "Introduction to Quantum Mechanics." },
    { title: "Nielsen & Chuang", by: "Michael Nielsen and Isaac Chuang", about: "Quantum Computation and Quantum Information." },
    { title: "Altland & Simons", by: "Alexander Altland and Ben Simons", about: "Condensed Matter Field Theory." },
    { title: "Griffiths, Electrodynamics", by: "David J. Griffiths", about: "Introduction to Electrodynamics." },
    { title: "Kreyszig", by: "Erwin Kreyszig", about: "Advanced Engineering Mathematics." },
  ],
  path: "My degree is in computer science, so I built the physics on purpose. I took three quantum electives and got the top grade in each, worked through Griffiths and Nielsen & Chuang, and I follow Mehran Kardar's lectures on statistical field theory. In my final year I added a course on Classical and Statistical Physics.",
}

export const PERSONAL = {
  intro: "Away from physics, I read about mythologies, Indian ones most of all. I like Indian architecture, riding my bike, books, music and poetry.",
  bronze: "The dancing Nataraja, after the Chola bronzes of Tamil Nadu. A two-metre one has stood at CERN since 2004, a gift from India. This one is a 3D model in chalk: drag it to turn it around.",
  plan: "Turn a square about its centre in equal steps and trace the outline. Four squares give sixteen points, the plan of each shrine in the Hoysala temple at Somanathapura.",
  tower: "Now stand it up. Every course of the tower is the same star again, a little smaller. This is a simplified version, built in code: change the squares and the whole temple changes, or drag it to walk around.",
  pillar: "Hoysala pillars come from turning too. The soapstone was soft enough to shape on a lathe. Drag this one to turn it.",
  bike: "Rudra is my bike, a Royal Enfield Super Meteor 650. It has a 270\u00b0 crank, so the two cylinders fire unevenly: 270\u00b0 apart, then 450\u00b0. That gap is the beat you hear when you rev it.",
  reading: "Mythology retold as thrillers, physics for everyone, a few classics, and manga.",
  shelf: [
    { title: "The Immortals of Meluha", by: "Amish Tripathi", about: "The first Shiva novel: a tribal chief from Tibet walks into a near-perfect empire." },
    { title: "The Hidden Hindu", by: "Akshat Gupta", about: "A captured aghori remembers far more years than one life holds." },
    { title: "The Krishna Key", by: "Ashwin Sanghi", about: "A murder mystery that hunts for what Krishna may have left behind." },
    { title: "Chanakya\u2019s Chant", by: "Ashwin Sanghi", about: "Ancient strategy and modern politics, told side by side." },
    { title: "Relativity", by: "Albert Einstein", about: "The special and the general theory, explained by the man himself." },
    { title: "A Brief History of Time", by: "Stephen Hawking", about: "From the Big Bang to black holes, with one equation." },
    { title: "The Motorcycle Diaries", by: "Ernesto Che Guevara", about: "Two friends, South America, and a Norton that doesn\u2019t last the trip." },
    { title: "Crime and Punishment", by: "Fyodor Dostoevsky", about: "A student commits a murder, then has to live inside his own head." },
    { title: "1984", by: "George Orwell", about: "Winston Smith keeps a diary where even thinking is watched." },
    { title: "Katabasis", by: "R. F. Kuang", about: "Two rival PhD students go down to hell to bring back their advisor." },
    { title: "Dune", by: "Frank Herbert", about: "A desert planet, the spice everyone wants, and a boy caught up in a prophecy." },
    { title: "Murder on the Orient Express", by: "Agatha Christie", about: "A snowed-in train, a dead passenger, and Hercule Poirot." },
    { title: "Harry Potter, all of it", by: "J. K. Rowling", about: "Seven books, one castle." },
    { title: "Days at the Morisaki Bookshop", by: "Satoshi Yagisawa", about: "A heartbroken woman moves in above her uncle\u2019s second-hand bookshop in Tokyo." },
    { title: "One Piece", by: "Eiichiro Oda", about: "A boy made of rubber sets out to become king of the pirates." },
  ],
  music: "Mostly rap, with J. Cole above everyone, and poetry.",
  shunya: "Zero, in the three scripts that have been part of my life: Telugu, Devanagari and Kannada. Shunya is the Sanskrit word for it, and my handle everywhere is 0Shunya0, with a zero on each side.",
}

const QEQC = "https://0shunya0.github.io/QEQC_course_website/"
const sheet = (file: string) => `${QEQC}resources/ta-notes/${file}.pdf`

/** The notes page: what I wrote for each course, unit by unit. */
export const COURSES = [
  {
    name: "Quantum Entanglement & Quantum Computing",
    role: "Teaching assistant, PES University, Aug to Dec 2025. Course instructor: Dr. Kaustav Bhowmick.",
    link: { label: "Open the full course site", href: QEQC, event: "notes-qeqc" },
    units: [
      {
        name: "Unit 1: Basics of quantum technology",
        sheets: [
          { title: "Unit 1 course pack", href: sheet("unit1_complete_notes"), text: "The whole unit. With Rithvik Gurukishan, 39 pages." },
          { title: "Mathematical foundations", href: sheet("unit1_lecture_notes"), text: "Sets, groups, the hierarchy of spaces, and setting up the lab. 31 pages." },
          { title: "The Bloch sphere", href: sheet("unit1_bloch_sphere"), text: "Pauli matrices, Bloch vectors, pure and mixed states. 17 pages." },
        ],
      },
      {
        name: "Unit 2: Quantum states algebra",
        sheets: [
          { title: "Unit 2 course pack", href: sheet("unit2_complete_notes"), text: "The whole unit. With Rithvik Gurukishan, 36 pages." },
          { title: "Dirac notation and matrix groups", href: sheet("unit2_lecture_notes"), text: "28 pages." },
          { title: "Density matrices", href: sheet("unit2_final_notes"), text: "Pure states, mixed states and the purity test. 17 pages." },
        ],
      },
      {
        name: "Unit 3: Entanglement and quantum information",
        sheets: [
          { title: "Entanglement and information", href: sheet("unit3_notes"), text: "Photon sources, dense coding, teleportation, error correction. 42 pages." },
          { title: "From Bell states to CHSH tests", href: sheet("unit3_extra_notes"), text: "The longer treatment, with protocols. 63 pages." },
        ],
      },
      {
        name: "Unit 4: Quantum computing",
        sheets: [
          { title: "Complexity and algorithms", href: sheet("unit4_notes_v2"), text: "Oracles, Deutsch-Jozsa, Simon, phase estimation, Shor, Grover. 64 pages." },
          { title: "The quantum Fourier transform", href: sheet("unit4_qft_notes"), text: "Theory, implementation and uses. 27 pages." },
          { title: "Algorithms in Qiskit", href: sheet("unit3_notes_v2"), text: "The same algorithms with working code. 45 pages." },
        ],
      },
      {
        name: "Question banks",
        sheets: [
          { title: "Units 1 and 2", href: `${QEQC}resources/question-bank/question_bank_units12.pdf`, text: "With Rithvik Gurukishan, 87 pages." },
          { title: "Units 3 and 4", href: `${QEQC}resources/question-bank/question_bank_units34.pdf`, text: "With Rithvik Gurukishan, 87 pages." },
        ],
      },
    ],
  },
  {
    name: "Quantum Transport & Logic Gates",
    role: "Teaching assistant, PES University, Jan to May 2026.",
    units: [
      {
        name: "Lecture handouts",
        sheets: [
          { title: "Quantum states, geometry and transport", href: "/notes/qtlg_tr-6.pdf", text: "Hilbert space, operators, uncertainty, confinement and the density of states. 36 pages." },
          { title: "Materials from first principles", href: "/notes/dft_prog-1.pdf", text: "Density functional theory, band diagrams, heterostructures, and first runs in Quantum ESPRESSO. 20 pages." },
        ],
      },
    ],
  },
  {
    name: "Introduction to Quantum Computing",
    role: "My own one-month course for PESU I/O, Aug to Nov 2025: gates, VQE, QAOA and noise-aware circuits, with labs on IBM Quantum.",
    units: [],
  },
]
