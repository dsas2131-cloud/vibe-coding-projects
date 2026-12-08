import React, {useId} from 'react';

// Original vector artwork. One palette and light direction across every game.
export const palette={ink:'#4a3428',red:'#d9483b',gold:'#f2b84b',jade:'#3e8e7e',paper:'#fbf3e4'};
export const artTypes=['jujube','basket','leaf','firefly','jar','lantern','dumpling','zongzi','mooncake','peach','knot','goldfish','tanghulu','chest','glass','cloth','coin','yuanbao','bow','arrow','target','meteor','box','jianzi','ball','mole','boat','car','wheel','pavilion','avatar','star','medal'];

export function Sprite({type,x=0,y=0,size=100,rotation=0,variant=0,className='',opacity=1}) {
  const uid=useId().replaceAll(':','');
  const id=n=>`${uid}${n}`;
  const paint=n=>`url(#${id(n)})`;
  const gold=paint('gold'),red=paint('red'),jade=paint('jade'),wood=paint('wood');
  const eye=(cx,cy)=><g><ellipse cx={cx} cy={cy} rx="3" ry="5" fill="#392c29" stroke="none"/><circle cx={cx+1} cy={cy-2} r="1" fill="white" stroke="none"/></g>;
  const shapes={
    glass:<><rect x="10" y="7" width="80" height="86" rx="9" fill="#d9eff0" fillOpacity=".7" stroke="#709c99" strokeWidth="5"/><path d="M17 59Q35 32 54 44T83 27V85H17Z" fill="#b3cdd0" stroke="none"/><path d="M23 30L39 17M25 42L51 19M61 78L77 63" fill="none" stroke="#fffefa" strokeWidth="5"/><path d="M71 24v14m-7-7h14" stroke="#fffefa" strokeWidth="3"/></>,
    cloth:<><path d="M16 18L77 12L91 74L72 89L10 78Z" fill="#edcf89" stroke="#a08048" strokeWidth="3"/><path d="M16 18L73 25L91 74L29 68Z" fill="#ffe7a7"/><path d="M29 68L24 79M40 72L37 84M55 74L53 86M70 77L69 88" stroke="#c4a36a" strokeWidth="2"/><path d="M27 31L66 35M31 43L69 47M35 55L73 59" fill="none" stroke="#e0bd76" strokeWidth="2"/></>,
    jujube:<><path d="M46 31Q39 16 60 8" fill="none" strokeWidth="4"/><path d="M53 18Q69 2 83 15Q77 32 53 18" fill={jade}/><path d="M48 26C19 17 18 67 37 84C57 103 81 66 72 41Q64 24 48 26Z" fill={red}/><path d="M39 37Q28 52 38 67" stroke="#ffb084" strokeWidth="5" fill="none"/><path d="M59 37Q71 57 53 80" fill="none" stroke="#a1312c" strokeWidth="2"/></>,
    basket:<><path d="M20 46C20 4 80 4 80 46" stroke="#966133" strokeWidth="7" fill="none"/><path d="M9 45L22 85Q50 99 78 85L91 45Z" fill={wood}/><path d="M16 54H84M19 65H81M22 76H78M30 48L34 89M46 48V92M63 48L60 91M78 49L71 87" stroke="#97612d" strokeWidth="2"/><ellipse cx="50" cy="45" rx="42" ry="11" fill="#a47744"/><ellipse cx="50" cy="43" rx="40" ry="9" fill="#62472f"/><path d="M10 46Q50 64 90 46" fill="none" stroke="#edc88b" strokeWidth="5"/></>,
    leaf:<><path d="M13 80Q4 15 86 13Q82 75 13 80" fill={jade}/><path d="M9 90L72 27M29 67L25 46M47 49L45 27M43 55L66 57" fill="none" stroke="#a8d19b" strokeWidth="3"/></>,
    firefly:<><ellipse className="firefly-wing firefly-wing-left" cx="27" cy="38" rx="21" ry="12" transform="rotate(30 27 38)" fill="#f4f5d2" fillOpacity=".85"/><ellipse className="firefly-wing firefly-wing-right" cx="73" cy="38" rx="21" ry="12" transform="rotate(-30 73 38)" fill="#f4f5d2" fillOpacity=".85"/><ellipse cx="50" cy="64" rx="16" ry="24" fill={gold}/><path d="M37 58H63M36 68H64" stroke="#d1a23b"/><circle cx="50" cy="35" r="15" fill="#36534b"/>{eye(45,34)}{eye(55,34)}<path d="M43 23L37 13M57 23L64 13"/><circle className="firefly-light" cx="50" cy="79" r="12" fill="#e8fc83" stroke="none"/></>,
    jar:<><path d="M30 19H70V32Q85 38 85 50V86Q50 102 15 86V50Q15 38 30 32Z" fill="#d9f1ed" fillOpacity=".25" stroke="#a9d8ce"/><>{variant===1?<ellipse cx="50" cy="19" rx="20" ry="5" fill="#233e35" stroke="#c6e9df" strokeWidth="3"/>:<path d="M27 20V10H73V20Z" fill={wood}/>}</><path d="M24 47V79M32 40L35 38" stroke="white" strokeOpacity=".8" strokeWidth="4"/><ellipse cx="50" cy="84" rx="28" ry="6" fill="#ecf7b0" fillOpacity=".2" stroke="none"/></>,
    lantern:<><path d="M32 17L27 8H73L68 17" fill={gold}/><path d="M20 19Q8 50 25 79Q50 94 75 79Q92 50 80 19Q50 9 20 19Z" fill={red}/><path d="M37 18Q29 50 38 81M63 18Q71 50 62 81" stroke="#f8b565" strokeWidth="2" fill="none"/><path d="M20 22Q50 31 80 22M24 75Q50 82 76 75" fill="none" stroke="#eec27c"/><path d="M38 83H62V90H38Z" fill={gold}/><path d="M50 90V99M45 93V98M55 93V98" stroke="#d9483b"/><ellipse cx="50" cy="54" rx="11" ry="17" fill="#ffe1a1" stroke="none" opacity=".8"/></>,
    dumpling:<><ellipse cx="50" cy="80" rx="44" ry="12" fill="#e7efdf"/><path d="M10 67Q20 20 51 29Q80 24 91 67Q56 91 10 67Z" fill="#fff1cb"/><path d="M18 61L26 49L29 57L37 39L42 51L51 35L58 50L66 39L71 56L79 49L84 63" fill="none" stroke="#cc9a58" strokeWidth="3"/><path d="M32 68Q53 76 72 65" fill="none" stroke="#e3bb7c"/></>,
    zongzi:<><path d="M49 12L90 76Q60 102 12 78Z" fill={jade}/><path d="M49 12L55 89L12 78M49 12L90 76L55 89" fill="none" stroke="#a8c184"/><path d="M29 44L77 51M19 63L83 68M44 23L37 87" fill="none" stroke="#f3d794" strokeWidth="4"/></>,
    mooncake:<><circle cx="50" cy="52" r="39" fill={wood}/><circle cx="50" cy="49" r="32" fill={gold}/>{Array.from({length:8},(_,i)=><path key={i} d="M50 22Q35 32 50 41Q65 32 50 22" fill="none" stroke="#b47b35" transform={`rotate(${i*45} 50 49)`}/>)}<circle cx="50" cy="49" r="12" fill="#c18a40"/><path d="M45 49H55M50 44V54" stroke="#f6d38b"/></>,
    peach:<><path d="M50 79Q11 97 11 53Q11 30 42 25L51 10L61 26Q91 31 89 57Q88 91 50 79Z" fill="#f9b7a6"/><path d="M51 15Q62 46 50 76" fill="none" stroke="#d77573"/><path d="M13 68Q32 68 48 84Q15 96 7 81M87 68Q68 68 52 84Q85 96 93 81" fill={jade}/></>,
    knot:<><path d="M50 9V23M50 78V97M40 83V97M60 83V97" stroke="#d9483b" strokeWidth="4"/><path d="M50 20L80 49L50 80L20 49ZM50 32L68 49L50 68L32 49ZM20 49L7 38L20 27L33 39M80 49L93 38L80 27L67 39" fill="none" stroke="#c64236" strokeWidth="6"/><circle cx="50" cy="49" r="8" fill={gold}/></>,
    goldfish:<><path d="M62 51Q88 15 95 29L89 51L96 77Q83 90 62 56" fill={red}/><ellipse cx="43" cy="52" rx="32" ry="24" fill={gold}/><path d="M36 30L53 13L64 35M37 75L52 87L62 69" fill={red}/>{eye(24,47)}<path d="M39 38Q50 52 39 67M49 35Q62 51 49 69" fill="none" stroke="#cb8436"/></>,
    tanghulu:<><path d="M50 15V98" stroke="#aa783f" strokeWidth="4"/>{[25,48,71].map(cy=><g key={cy}><circle cx="50" cy={cy} r="14" fill={red}/><path d={`M43 ${cy-6}L46 ${cy-8}`} stroke="#ffdec0" strokeWidth="4"/></g>)}</>,
    chest:<><path d={variant?'M13 39L18 13Q50 1 82 13L87 39Z':'M13 51V31Q50 6 87 31V51Z'} fill={wood}/>{variant?<path d="M21 42Q50 16 79 42L87 64H13Z" fill="#fff0a3" stroke="#e0ad43"/>:null}<path d="M13 48H87V86Q50 99 13 86Z" fill={wood}/><path d="M27 27V89M73 27V89M13 54H87" stroke="#edc36d" strokeWidth="7"/><rect x="42" y="48" width="16" height="21" rx="3" fill={gold}/><circle cx="50" cy="59" r="3" fill="#78532a" stroke="none"/></>,
    coin:<><circle cx="50" cy="50" r="41" fill={gold}/><circle cx="50" cy="50" r="33" fill="none" stroke="#b87c30" strokeWidth="3"/><path d="M38 38H62V62H38Z" fill="#b1843d"/><path d="M41 41H59V59H41Z" fill="#f8e7b0" stroke="none"/><path d="M24 31L32 24M23 39L27 35" stroke="#fff2ba" strokeWidth="4"/></>,
    yuanbao:<><path d="M8 35Q28 53 50 45Q72 53 92 35L79 77Q50 98 21 77Z" fill={gold}/><ellipse cx="50" cy="44" rx="24" ry="19" fill={gold}/><path d="M26 48Q50 62 74 48M26 74Q50 84 74 74" stroke="#fff0b0" fill="none" strokeWidth="3"/></>,
    bow:<><path d="M39 8Q90 49 39 92L45 67L55 50L45 33Z" fill={wood}/><path d="M43 13Q78 49 43 87" fill="none" stroke="#f3c078" strokeWidth="3"/><path d="M54 40V60" stroke="#b34335" strokeWidth="8"/></>,
    arrow:<><path d="M8 50H85" stroke="#9b6b3b" strokeWidth="4"/><path d="M77 41L94 50L77 59Z" fill="#d9d6c7"/><path d="M25 49L10 36L8 47L24 59L34 59L25 50M26 51L10 64L8 53" fill={red}/></>,
    target:<>{[43,34,25,16,7].map((r,i)=><circle key={r} cx="50" cy="50" r={r} fill={['#d4b580','#fbf3e4','#3e8e7e','#d9483b','#f2b84b'][i]} stroke={i===0?'#4a3428':'#fff1cb'} strokeWidth={i===0?3:1}/>)}<path d="M27 87L20 99M73 87L80 99" stroke="#896b47" strokeWidth="5"/></>,
    meteor:<><path d="M24 61Q37 19 88 7L74 40L94 30Q85 66 52 81Z" fill="#ee8650" stroke="#b95236"/><path d="M34 67Q49 39 75 28L62 55" fill="#f5c86e" stroke="none"/><path d="M12 58L25 43L50 45L65 65L55 88L30 96L10 80Z" fill="#94816b"/><circle cx="31" cy="65" r="8" fill="#6e6057"/><circle cx="46" cy="82" r="5" fill="#6e6057"/><path d="M18 65L22 58" stroke="#c9b69b" strokeWidth="4"/></>,
    box:<><path d="M12 31L50 14L88 31V78L50 94L12 78Z" fill={wood}/><path d="M12 31L50 49L88 31M50 49V94" fill="none"/><path d="M36 21L73 39V57L62 62V44L25 26" fill="#f7d39c" strokeWidth="1"/><path d="M23 64L37 71M23 70L37 77" stroke="#a67740" strokeWidth="2"/></>,
    jianzi:<><path d="M48 76Q21 17 32 10Q50 5 51 65Q49 5 63 9Q80 19 53 76Q70 21 84 29Q95 40 57 79Q22 79 11 38Q18 21 45 73" fill="#f3d491"/><path d="M32 15L50 80M64 15L51 80M18 38L48 80M80 34L54 80" fill="none" stroke="#bd7553" strokeWidth="2"/><ellipse cx="51" cy="84" rx="18" ry="11" fill={red}/><path d="M35 80Q51 90 67 80" fill="none" stroke="#f0b478"/></>,
    ball:<><circle cx="50" cy="50" r="41" fill="#fff8e9"/><path d="M50 30L68 43L61 65H39L32 43Z" fill="#3b5249"/><path d="M50 30V9M68 43L90 36M61 65L75 84M39 65L25 84M32 43L10 36" fill="none" stroke="#3b5249" strokeWidth="3"/><path d="M33 18Q22 23 18 36" stroke="white" strokeWidth="5" fill="none"/></>,
    mole:<><ellipse cx="50" cy="84" rx="43" ry="10" fill="#49664f" stroke="none"/><circle cx="27" cy="35" r="12" fill={wood}/><circle cx="73" cy="35" r="12" fill={wood}/><path d="M23 79V49Q22 22 50 22Q78 22 77 49V79Q50 92 23 79" fill={wood}/><ellipse cx="50" cy="67" rx="22" ry="15" fill="#f9dfb2"/>{variant?<path d="M33 43L43 53M43 43L33 53M57 43L67 53M67 43L57 53" strokeWidth="3"/>:<>{eye(37,47)}{eye(63,47)}</>}<ellipse cx="50" cy="60" rx="8" ry="5" fill="#704a32"/><path d="M43 69Q50 77 57 69" fill="none"/><path d="M18 82Q50 94 82 82" stroke="#8b6647" strokeWidth="5"/></>,
    boat:<><path d="M5 58Q55 67 87 48L95 22L85 14L72 24L78 36L72 49L12 47Z" fill={red}/><path d="M14 59Q42 80 74 61" fill={wood}/><path d="M10 54Q45 67 78 50" stroke="#f8d489" strokeWidth="3" fill="none"/><circle cx="85" cy="23" r="2" fill="#fff7db"/>{[25,44,63].map(cx=><g key={cx}><circle cx={cx} cy="34" r="6" fill="#f1c393"/><path d={`M${cx-5} 41H${cx+5}L${cx+8} 51H${cx-8}Z`} fill={jade}/><path d={`M${cx-3} 44L${cx+10} 74`} stroke="#ba8747" strokeWidth="3"/></g>)}</>,
    car:<><path d="M7 54L22 45L32 23H65L81 46L93 54V78H7Z" fill={red}/><path d="M35 29H60L71 46H27Z" fill="#b9d7cc"/><path d="M48 30V45"/><path d="M11 57H24M80 57H89" stroke="#fff0ad" strokeWidth="5"/><path d="M19 71H83" stroke="#b33d34" strokeWidth="3"/><circle cx="27" cy="76" r="13" fill="#4a4340"/><circle cx="74" cy="76" r="13" fill="#4a4340"/><circle cx="27" cy="76" r="6" fill="#dfc89e"/><circle cx="74" cy="76" r="6" fill="#dfc89e"/></>,
    wheel:<><circle cx="50" cy="50" r="38" fill="#3d3d36"/><circle cx="50" cy="50" r="24" fill="#dfcfb1"/>{[0,60,120].map(a=><path key={a} d="M27 50H73" transform={`rotate(${a} 50 50)`} stroke="#9f8d70" strokeWidth="5"/>)}<circle cx="50" cy="50" r="6" fill="#a36c43"/></>,
    pavilion:<><path d="M20 89H80M26 43V88M74 43V88M18 86H82V94H18" stroke="#9e4436" strokeWidth="6"/><path d="M7 43Q37 34 50 10Q63 34 93 43Q70 53 50 44Q30 53 7 43Z" fill="#4c6e65"/><path d="M16 41Q50 40 50 14M84 41Q50 40 50 14" fill="none" stroke="#8fa38c"/><path d="M32 61H68M32 77H68M50 62V76" stroke="#b5754a" strokeWidth="3"/></>,
    avatar:<><path d="M35 64L25 94M61 64L77 94" stroke="#4d7066" strokeWidth="9"/><path d="M47 39V67M47 45L22 54M47 45L77 48" stroke="#d49056" strokeWidth="10"/><circle cx="47" cy="25" r="14" fill="#efd0a3"/><path d="M23 19Q47 1 71 19Z" fill={wood}/><ellipse cx="47" cy="18" rx="30" ry="5" fill={gold}/></>,
    star:<path d="M50 7L63 34L93 39L71 60L76 91L50 77L24 91L29 60L7 39L37 34Z" fill={gold}/>,
    medal:<><path d="M18 8H39L54 48L35 58ZM61 8H82L65 58L46 48Z" fill={red}/><circle cx="50" cy="63" r="31" fill={gold}/><circle cx="50" cy="63" r="24" stroke="#fff0b0" fill="none"/><path d="M50 43L56 56L70 58L60 68L63 82L50 75L37 82L40 68L30 58L44 56Z" fill="#fff0b0" stroke="#bc873b"/></>,
  };
  return <svg x={x-size/2} y={y-size/2} width={size} height={size} viewBox="0 0 100 100" className={`game-sprite ${className}`} opacity={opacity} overflow="visible" aria-hidden="true">
    <defs>
      <linearGradient id={id('gold')} x2=".8" y2="1"><stop stopColor="#ffe8a3"/><stop offset=".48" stopColor="#efbd5b"/><stop offset="1" stopColor="#c9913d"/></linearGradient>
      <linearGradient id={id('red')} x2=".8" y2="1"><stop stopColor="#f67f5f"/><stop offset=".5" stopColor="#d94c3c"/><stop offset="1" stopColor="#a83433"/></linearGradient>
      <linearGradient id={id('jade')} x2="1" y2="1"><stop stopColor="#a2b97e"/><stop offset=".45" stopColor="#609879"/><stop offset="1" stopColor="#2f7066"/></linearGradient>
      <linearGradient id={id('wood')} x2=".7" y2="1"><stop stopColor="#edca8d"/><stop offset=".5" stopColor="#c79658"/><stop offset="1" stopColor="#99703f"/></linearGradient>
    </defs>
    <g transform={`rotate(${rotation} 50 50)`} stroke={palette.ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">{shapes[type]||shapes.star}</g>
  </svg>;
}

const heroes={firefly:'firefly',flip:'mooncake',fruit:'jujube',boat:'boat',cloud:'glass',target:'target',space:'meteor',coins:'yuanbao',box:'box',shuttle:'jianzi',lantern:'lantern',bridge:'pavilion',car:'car',goal:'ball',limbo:'avatar',mole:'mole',baduan:'avatar'};
export function GameCover({type,className=''}){
  const night=['firefly','space','lantern'].includes(type);
  return <svg className={`art game-cover ${className}`} viewBox="0 0 320 220" aria-hidden="true">
    <rect x="12" y="8" width="296" height="204" rx="32" fill={night?'#263d50':'#f3e9d0'}/>
    <circle cx="222" cy="53" r="26" fill={night?'#f2dc9d':'#e5b574'} opacity=".8"/>
    <path d="M12 151Q58 108 111 152T215 143T308 139V180H12" fill={night?'#34565c':'#a9b998'} opacity=".65"/>
    <path d="M12 177Q72 142 143 179T308 165V181Q307 212 276 212H44Q12 211 12 181Z" fill={night?'#244a50':'#739b85'} opacity=".8"/>
    <path d="M33 61Q55 43 77 59M240 109Q265 90 285 103" fill="none" stroke={night?'#c0cfbb':'#fff9eb'} strokeWidth="8" strokeLinecap="round" opacity=".65"/>
    <Sprite type={heroes[type]} x={165} y={113} size={155}/>
    <Sprite type={type==='fruit'?'basket':type==='cloud'?'cloth':type==='flip'?'lantern':'leaf'} x={type==='cloud'?218:73} y={159} size={61} rotation={-15}/>
    <Sprite type="star" x={258} y={143} size={29}/>
  </svg>;
}
