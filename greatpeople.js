// Great people: real scientists, artists, engineers, healers and thinkers who arrive in your nation in the year of their best-known work.
// k: sci | art | eng | heal | idea. who: the nation codes they belong to. y: the year of the work named in w.
const GREAT = [
  // Great Britain
  {id:'newton', n:'Isaac Newton', y:1704, who:['GBR'], k:'sci', w:'Opticks, and the presidency of the Royal Society'},
  {id:'smith', n:'Adam Smith', y:1776, who:['GBR'], k:'idea', w:'The Wealth of Nations'},
  {id:'watt', n:'James Watt', y:1776, who:['GBR'], k:'eng', w:'the first commercial Watt steam engines'},
  {id:'lovelace', n:'Ada Lovelace', y:1843, who:['GBR'], k:'sci', w:'the first published computer program, for Babbage\'s Analytical Engine'},
  {id:'nightingale', n:'Florence Nightingale', y:1855, who:['GBR'], k:'heal', w:'cutting deaths at the Scutari military hospital'},
  {id:'darwin', n:'Charles Darwin', y:1859, who:['GBR'], k:'sci', w:'On the Origin of Species'},
  {id:'fleming', n:'Alexander Fleming', y:1928, who:['GBR'], k:'heal', w:'the discovery of penicillin'},
  {id:'turing', n:'Alan Turing', y:1936, who:['GBR'], k:'sci', w:'On Computable Numbers, the theory of the computer'},
  {id:'bernerslee', n:'Tim Berners-Lee', y:1989, who:['GBR'], k:'eng', w:'the proposal for the World Wide Web'},
  // France
  {id:'voltaire', n:'Voltaire', y:1734, who:['FRA'], k:'idea', w:'the Philosophical Letters'},
  {id:'lavoisier', n:'Antoine Lavoisier', y:1789, who:['FRA'], k:'sci', w:'the Elementary Treatise on Chemistry'},
  {id:'hugo', n:'Victor Hugo', y:1862, who:['FRA'], k:'art', w:'Les Misérables'},
  {id:'monet', n:'Claude Monet', y:1874, who:['FRA'], k:'art', w:'Impression, Sunrise and the first Impressionist exhibition'},
  {id:'pasteur', n:'Louis Pasteur', y:1885, who:['FRA'], k:'heal', w:'the first rabies vaccine'},
  {id:'curie', n:'Marie Curie', y:1903, who:['FRA'], k:'sci', w:'the Nobel Prize for research on radioactivity'},
  // Spain
  {id:'goya', n:'Francisco Goya', y:1799, who:['ESP'], k:'art', w:'Los Caprichos'},
  {id:'gaudi', n:'Antoni Gaudí', y:1883, who:['ESP'], k:'art', w:'taking charge of the Sagrada Família'},
  {id:'cajal', n:'Santiago Ramón y Cajal', y:1906, who:['ESP'], k:'sci', w:'the Nobel Prize for mapping the neuron'},
  {id:'picasso', n:'Pablo Picasso', y:1937, who:['ESP'], k:'art', w:'Guernica'},
  // Prussia / Germany
  {id:'kant', n:'Immanuel Kant', y:1781, who:['PRU','DEU'], k:'idea', w:'the Critique of Pure Reason, written in Königsberg'},
  {id:'humboldt', n:'Alexander von Humboldt', y:1845, who:['PRU','DEU'], k:'sci', w:'Kosmos'},
  {id:'siemens', n:'Werner von Siemens', y:1866, who:['PRU','DEU'], k:'eng', w:'the self-excited dynamo'},
  {id:'koch', n:'Robert Koch', y:1882, who:['PRU','DEU'], k:'heal', w:'identifying the tuberculosis bacterium'},
  {id:'benz', n:'Carl Benz', y:1886, who:['PRU','DEU'], k:'eng', w:'the Benz Patent-Motorwagen, the first practical car'},
  {id:'einstein', n:'Albert Einstein', y:1915, who:['PRU','DEU'], k:'sci', w:'general relativity, completed in Berlin'},
  // Austria
  {id:'mozart', n:'Wolfgang Amadeus Mozart', y:1786, who:['AUT'], k:'art', w:'The Marriage of Figaro'},
  {id:'beethoven', n:'Ludwig van Beethoven', y:1808, who:['AUT'], k:'art', w:'the Fifth Symphony, premiered in Vienna'},
  {id:'semmelweis', n:'Ignaz Semmelweis', y:1847, who:['AUT'], k:'heal', w:'handwashing in Vienna\'s maternity clinic'},
  {id:'mendel', n:'Gregor Mendel', y:1866, who:['AUT'], k:'sci', w:'the laws of heredity, published in Brünn'},
  {id:'freud', n:'Sigmund Freud', y:1900, who:['AUT'], k:'idea', w:'The Interpretation of Dreams'},
  // Russia
  {id:'lomonosov', n:'Mikhail Lomonosov', y:1755, who:['RUS'], k:'sci', w:'founding Moscow University'},
  {id:'pushkin', n:'Alexander Pushkin', y:1833, who:['RUS'], k:'art', w:'Eugene Onegin'},
  {id:'mendeleev', n:'Dmitri Mendeleev', y:1869, who:['RUS'], k:'sci', w:'the periodic table'},
  {id:'tolstoy', n:'Leo Tolstoy', y:1869, who:['RUS'], k:'art', w:'War and Peace'},
  {id:'tchaikovsky', n:'Pyotr Tchaikovsky', y:1877, who:['RUS'], k:'art', w:'Swan Lake'},
  {id:'korolev', n:'Sergei Korolev', y:1957, who:['RUS','SOV'], k:'eng', w:'Sputnik, the first satellite'},
  // Netherlands
  {id:'boerhaave', n:'Herman Boerhaave', y:1708, who:['NLD'], k:'heal', w:'the Institutes of Medicine and bedside teaching at Leiden'},
  {id:'vangogh', n:'Vincent van Gogh', y:1889, who:['NLD'], k:'art', w:'The Starry Night'},
  {id:'lorentz', n:'Hendrik Lorentz', y:1902, who:['NLD'], k:'sci', w:'the Nobel Prize for the theory of the electron'},
  // Sweden
  {id:'linnaeus', n:'Carl Linnaeus', y:1735, who:['SWE'], k:'sci', w:'Systema Naturae'},
  {id:'celsius', n:'Anders Celsius', y:1742, who:['SWE'], k:'sci', w:'the centigrade temperature scale'},
  {id:'nobel', n:'Alfred Nobel', y:1867, who:['SWE'], k:'eng', w:'the patent for dynamite'},
  {id:'lagerlof', n:'Selma Lagerlöf', y:1909, who:['SWE'], k:'art', w:'the Nobel Prize in Literature, the first for a woman'},
  // Portugal
  {id:'pombal', n:'Marquis of Pombal', y:1755, who:['PRT'], k:'eng', w:'rebuilding Lisbon after the earthquake'},
  {id:'pessoa', n:'Fernando Pessoa', y:1934, who:['PRT'], k:'art', w:'Mensagem'},
  {id:'amalia', n:'Amália Rodrigues', y:1952, who:['PRT'], k:'art', w:'taking fado to the world'},
  {id:'saramago', n:'José Saramago', y:1998, who:['PRT'], k:'art', w:'the Nobel Prize in Literature'},
  // Ottoman Empire / Turkey
  {id:'muteferrika', n:'İbrahim Müteferrika', y:1729, who:['TUR'], k:'eng', w:'the first Ottoman Turkish printing press'},
  {id:'namikkemal', n:'Namık Kemal', y:1873, who:['TUR'], k:'idea', w:'Vatan yahut Silistre, a call for liberty and the nation'},
  {id:'hikmet', n:'Nâzım Hikmet', y:1936, who:['TUR'], k:'art', w:'The Epic of Sheikh Bedreddin'},
  {id:'pamuk', n:'Orhan Pamuk', y:2006, who:['TUR'], k:'art', w:'the Nobel Prize in Literature'},
  // United States
  {id:'edison', n:'Thomas Edison', y:1879, who:['USA'], k:'eng', w:'a practical incandescent light bulb'},
  {id:'twain', n:'Mark Twain', y:1884, who:['USA'], k:'art', w:'Adventures of Huckleberry Finn'},
  {id:'wright', n:'The Wright brothers', y:1903, who:['USA'], k:'eng', w:'the first powered flight'},
  {id:'salk', n:'Jonas Salk', y:1955, who:['USA'], k:'heal', w:'the polio vaccine'},
  {id:'hopper', n:'Grace Hopper', y:1959, who:['USA'], k:'sci', w:'COBOL, a computer language in plain words'},
  {id:'mlk', n:'Martin Luther King Jr.', y:1963, who:['USA'], k:'idea', w:'"I Have a Dream"'},
  // Mexico
  {id:'velasco', n:'José María Velasco', y:1875, who:['MEX'], k:'art', w:'The Valley of Mexico'},
  {id:'rivera', n:'Diego Rivera', y:1929, who:['MEX'], k:'art', w:'the National Palace murals'},
  {id:'camarena', n:'Guillermo González Camarena', y:1940, who:['MEX'], k:'eng', w:'a patent for colour television'},
  {id:'kahlo', n:'Frida Kahlo', y:1939, who:['MEX'], k:'art', w:'The Two Fridas'},
  {id:'paz', n:'Octavio Paz', y:1990, who:['MEX'], k:'art', w:'the Nobel Prize in Literature'},
  {id:'molina', n:'Mario Molina', y:1995, who:['MEX'], k:'sci', w:'the Nobel Prize for the ozone-hole chemistry'},
  // Canada
  {id:'bell', n:'Alexander Graham Bell', y:1876, who:['CAN'], k:'eng', w:'the first long-distance call, from Brantford to Paris, Ontario'},
  {id:'montgomery', n:'Lucy Maud Montgomery', y:1908, who:['CAN'], k:'art', w:'Anne of Green Gables'},
  {id:'banting', n:'Frederick Banting', y:1922, who:['CAN'], k:'heal', w:'insulin'},
  {id:'penfield', n:'Wilder Penfield', y:1934, who:['CAN'], k:'heal', w:'the Montreal Neurological Institute'},
  // Savoy / Italy
  {id:'lagrange', n:'Joseph-Louis Lagrange', y:1757, who:['SAR'], k:'sci', w:'founding the Turin academy of sciences'},
  {id:'verdi', n:'Giuseppe Verdi', y:1842, who:['SAR','ITA'], k:'art', w:'Nabucco'},
  {id:'marconi', n:'Guglielmo Marconi', y:1895, who:['ITA'], k:'eng', w:'the first radio transmissions'},
  {id:'montessori', n:'Maria Montessori', y:1907, who:['ITA'], k:'idea', w:'the first Casa dei Bambini'},
  {id:'fermi', n:'Enrico Fermi', y:1934, who:['ITA'], k:'sci', w:'slow-neutron nuclear reactions'},
  // Denmark
  {id:'holberg', n:'Ludvig Holberg', y:1722, who:['DNK'], k:'art', w:'the comedies for Copenhagen\'s first Danish theatre'},
  {id:'orsted', n:'Hans Christian Ørsted', y:1820, who:['DNK'], k:'sci', w:'electromagnetism'},
  {id:'andersen', n:'Hans Christian Andersen', y:1835, who:['DNK'], k:'art', w:'his first fairy tales'},
  {id:'kierkegaard', n:'Søren Kierkegaard', y:1843, who:['DNK'], k:'idea', w:'Either/Or'},
  {id:'bohr', n:'Niels Bohr', y:1913, who:['DNK'], k:'sci', w:'the Bohr model of the atom'},
];
// What each kind of great person can be asked to do: two choices, as event effects.
const GREAT_KIND = {
  sci: {t:'Great Scientist', i:'⚗', c:[{t:'Fund their research', eff:{sci:3}}, {t:'Found an academy in their name', eff:{sm:0.03}}]},
  art: {t:'Great Artist', i:'♪', c:[{t:'Celebrate the work', eff:{cul:20}}, {t:'A national commission', eff:{cul:8, stab:3}}]},
  eng: {t:'Great Engineer', i:'⚒', c:[{t:'Put them to work on a project', eff:{prod:2}}, {t:'Back their company', eff:{e:1.5}}]},
  heal: {t:'Great Healer', i:'✚', c:[{t:'Spread the practice nationwide', eff:{le:0.5}}, {t:'Train a new generation', eff:{pop:0.5, le:0.2}}]},
  idea: {t:'Great Thinker', i:'✒', c:[{t:'Teach it in the schools', eff:{cul:10, sm:0.015}}, {t:'Let it shape the government', eff:{stab:4, e:0.5}}]}
};
