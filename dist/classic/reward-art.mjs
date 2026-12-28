import {CATEGORIES} from './reward-catalog.mjs';
export const escapeXML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const path=d=>`<path d="${d}"/>`,circle=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`,rect=(x,y,w,h,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
// Each pictogram is original, code-native line artwork in a 100×100 coordinate space.
const shapes={
 abacus:rect(-40,-40,80,80,4)+path('M-40-20H40M-40 0H40M-40 20H40')+[-20,0,20].map((y,i)=>circle(-20+i*12,y,7)+circle(12+i*7,y,7)).join(''),
 acorn:path('M-28-7Q-35 30 0 43Q35 30 28-7M-34-8Q-30-35 0-34Q30-35 34-8ZM0-34Q-5-45 8-48M-25-18L-10-30M-10-13L6-31M6-13L22-28'),
 anchor:circle(0,-31,9)+path('M0-22V37M-32 8Q-30 35 0 42Q30 35 32 8M-40 13L-32 4-23 14M23 14L32 4 40 13M-19-10H19'),
 anvil:path('M-42-20H42L25-2H12V25H31V37H-30V25H-12V-2L-42-10Z'),
 apple:path('M0-21C-43-47-52 20-15 39Q0 33 13 39C48 25 47-45 0-21ZM0-21Q-2-38 8-45M5-31Q29-47 29-27Q15-20 5-31'),
 arrow:path('M-43-10H10V-28L43 0 10 28V10H-43Z'),
 balloon:path('M0 20C-50-5-36-44 0-44S50-5 0 20L-6 27H6ZM0 27Q-12 38 2 48'),
 bandage:rect(-45,-16,90,32,13)+rect(-13,-15,26,30,2)+path('M-31-5H-29M-31 5H-29M29-5H31M29 5H31'),
 barbell:path('M-30 0H30')+rect(-44,-30,13,60,3)+rect(31,-30,13,60,3)+rect(-30,-22,10,44,2)+rect(20,-22,10,44,2),
 basket:path('M-40-5H40L29 36H-29ZM-25-5Q-25-48 0-48Q25-48 25-5M-23 0L-18 30M0-3V33M23 0L18 30M-34 12H34M-31 25H31'),
 baton:path('M-35 38L28-36')+circle(31,-39,6),
 beacon:path('M0-44L19-23 0-2-19-23ZM0-2V36M-17 38H17M-31-23H-41M31-23H41M0-49V-55'),
 bell:path('M-34 23Q-24 10-24-10Q-24-34 0-34Q24-34 24-10Q24 10 34 23ZM-14 27Q0 48 14 27')+circle(0,-40,5),
 belt:rect(-46,-13,92,26,2)+rect(-12,-19,31,38,3)+path('M4-12V12M4 0H25M-32 0H-30M34 0H36'),
 binoculars:path('M-36-33H-14L-8 25M14-33H36L43 25M-14-14H14M-22-33V-40M22-33V-40')+circle(-25,23,20)+circle(25,23,20),
 blanket:path('M-41-35Q0-45 41-35L36 39Q0 27-36 39ZM-24-35L-20 34M-6-39L-4 31M14-39L12 32M30-37L27 35M-40-14H40M-39 7H38M-38 25H37'),
 boat:path('M-46 8H46L28 35H-26ZM0-43V7M-5-34L-37 1H-5ZM7-30L37 1H7M-42 44Q-20 37 0 44T42 44'),
 book:path('M0-29Q-20-41-43-32V32Q-20 23 0 37Q20 23 43 32V-32Q20-41 0-29V37M-33-18L-10-13M-33-5L-10 0M-33 8L-10 13M10-13L33-18M10 0L33-5M10 13L33 8'),
 box:path('M-36-22L0-38 36-22V24L0 42-36 24ZM-36-22L0-4 36-22M0-4V42M-18-30L18-12V10'),
 bridge:path('M-45 32V-18M45 32V-18M-45-15Q0 36 45-15M-45 15Q0 48 45 15M-30-3V25M-15 6V32M0 10V36M15 6V32M30-3V25'),
 brush:path('M-11 8L23-43 34-35 2 14ZM-11 9Q-35 6-37 39Q-11 46 3 15Z'),
 bubble:circle(0,0,40)+path('M-25-13Q-20-28-7-30M13 29Q28 21 30 10'),
 button:circle(0,0,40)+circle(0,0,29)+[-10,10].flatMap(x=>[-10,10].map(y=>circle(x,y,4))).join(''),
 cactus:path('M-10 40V-29Q0-46 10-29V-4H23V-25Q36-34 36-20V4Q36 13 10 13V40M-10 8H-27Q-38 8-38-4V-18Q-26-31-26-16V-5H-10M-21 40H22'),
 clap:path('M-38 22L-24-12Q-17-21-13-12L-19 8-5-28Q2-37 7-26L-2 10 14-16Q22-21 24-11L11 27-2 40ZM10 40L30 25 39-4M-32-27L-40-35M-9-40V-49M30-27L40-33'),
 cliff:path('M-46 42V-28H24L8-7 18 13-2 42ZM-35-14H7M-36 7H-4M-30 29H-13'),
 clipboard:rect(-32,-36,64,78,4)+rect(-15,-44,30,15,4)+path('M-20-13H20M-20 1H20M-20 15H12M-20 28H17'),
 clock:circle(0,0,40)+path('M0-27V0L20 12M0-36V-32M36 0H32M0 36V32M-36 0H-32'),
 cloud:path('M-31 25C-59 24-50-9-28-9C-30-42 17-45 23-16C54-20 59 24 31 25Z'),
 comet:circle(15,15,24)+path('M-39-44L9-9M-47-21L-9 15M-17-48L23-9M13 3L21 12'),
 compass:circle(0,0,40)+path('M0-31L12 8-25 23ZM0-31L-12-8 25-23ZM-4-43H4M-35 0H-28M28 0H35'),
 cookie:path('M34-25A42 42 0 1 0 42 9Q23 9 28-7Q9-10 14-29Q25-21 34-25Z')+circle(-14,-15,4)+circle(-20,13,5)+circle(9,24,4)+circle(2,0,3),
 crayon:path('M-39 27L21-33 38-16-22 44ZM21-33L29-45 38-16M-26 16L-8 33M7-17L24 0'),
 crown:path('M-36 28L-44-27-15-6 0-39 15-6 44-27 36 28ZM-35 17H35')+circle(0,6,5),
 crumb:path('M-31-6L-22-19-10-5-15 8ZM11 16L26 5 34 25 17 36ZM4-33L18-27 9-15Z'),
 crystal:path('M0-43L27-18 20 29 0 43-22 27-29-19ZM0-43L-9-8 0 43 10-8ZM-29-19L-9-8 10-8 27-18'),
 curtain:path('M-45-40H45M-40-35H-3Q-3-5-28 5L-8 40H-40ZM40-35H3Q3-5 28 5L8 40H40ZM-40 5H-23M23 5H40'),
 dictionary:rect(-35,-42,70,84,3)+path('M-22-42V42M-8-19L1-1M1-19L-8-1M10 7H25M10 20H25'),
 door:rect(-31,-44,62,88,3)+rect(-23,-34,46,67,1)+circle(13,3,3),
 dustpan:path('M-8 1V-42H6V1M-30 0H30L44 36H-44ZM-32 24H32'),
 easel:path('M0-46L-36 45M0-46L36 45M-40 12H40M0 12V45')+rect(-30,-33,60,43,2),
 envelope:rect(-45,-29,90,58,3)+path('M-45-29L0 5 45-29M-45 29L-13-6M45 29L13-6'),
 fan:circle(0,-8,34)+path('M0 26V43M-23 43H23M0-8Q-34-38-8-37Q10-33 0-8Q43-11 23 12Q7 22 0-8Q-17 31-29 8Q-37-12 0-8'),
 feather:path('M-30 41Q-24-29 37-43Q43 20-30 41ZM-30 41L29-32M-17 14L10 9M-10 2L-8-21M3-11L24-14M-24 30L0 26'),
 fern:path('M0 44Q-7 0 12-43M-1 30Q-40 29-31 8Q-7 9-1 30M-1 12Q34 6 28-11Q4-9-1 12M0-6Q-28-10-21-27Q-3-23 0-6M5-23Q28-27 24-41Q12-41 5-23'),
 fish:path('M-35 0Q-5-34 28 0Q-5 34-35 0ZM28 0L46-21V21ZM-4-15L5-28 14-12')+circle(-18,-2,3),
 flag:path('M-23 44V-43M-23-42H34L22-25 34-8H-23M-39 44H-7'),
 flower:circle(0,-8,10)+[-35,37,109,181,253].map(a=>`<ellipse cx="0" cy="-29" rx="10" ry="16" transform="rotate(${a} 0 -8)"/>`).join('')+path('M0 15V46M0 36Q-28 17-26 35Q-9 48 0 36'),
 frame:rect(-43,-40,86,80,2)+rect(-32,-29,64,58,1)+path('M-43-40L-32-29M43 40L32 29M43-40L32-29M-43 40L-32 29'),
 gauge:path('M-40 26A44 44 0 1 1 40 26ZM0 15L22-22M-29 6L-35 2M-20-15L-25-22M0-23V-33M27-10L34-15')+circle(0,15,6),
 gear:path('M-12-44H12L16-31 28-27 39-32 49-13 38-4 38 8 48 17 36 35 24 30 12 37 9 49H-12L-15 36-27 29-39 33-49 13-38 4-38-9-47-18-34-36-22-30-13-35Z')+circle(0,0,17),
 hat:path('M-43 28Q0 44 43 28V18L23 15 18-35H-20L-24 15-43 18ZM-24 9H23'),
 heart:path('M0 37C-68-4-32-52 0-23C32-52 68-4 0 37Z'),
 hinge:rect(-35,-36,70,72,3)+rect(-6,-40,12,80,3)+path('M-6-20H6M-6 0H6M-6 20H6')+circle(-21,-21,3)+circle(21,21,3),
 hoop:'<ellipse cx="0" cy="0" rx="33" ry="45" fill="none"/>',
 horizon:path('M-45 20H45M-29 15A30 30 0 0 1 29 15M-40 31H-13M0 38H36'),
 horn:path('M-37 15L-9 7 32-34 38-21 6 22-29 30ZM-36 14L-44 20-36 34-27 30M-2 10L7 20'),
 hourglass:path('M-30-42H30M-30 42H30M-25-39Q-25-9 0 0Q25 9 25 39M25-39Q25-9 0 0Q-25 9-25 39M-20-27H20M-18 31L0 10 18 31Z'),
 ink:path('M-15-42H15V-22L31-8V37H-31V-8L-15-22ZM-15-31H15M-28 9Q-13-3 1 9T28 9'),
 iron:path('M-42 22Q-25-15 35-8L42 22ZM-17-9V-27Q-17-43 9-39L28-35V-9M-39 30H42'),
 jar:path('M-24-42H24V-28Q36-22 36-6V37Q0 46-36 37V-6Q-36-22-24-28ZM-24-33H24M-23-5H23M-23 11H23'),
 kazoo:path('M-43-11L40-22V20L-43 11ZM-7-14V-34H13V-17M-39-4H-27'),
 kite:path('M0-44L34-6 0 25-34-6ZM0-44V25M-34-6H34M0 25Q-16 41 8 46M0 36L-8 30V41Z'),
 ladder:path('M-24-45V45M24-45V45M-24-30H24M-24-10H24M-24 10H24M-24 30H24'),
 lantern:path('M-25-23H25L35 32H-35ZM-20-23Q-23-49 0-49Q23-49 20-23M-24-32H24M-37 39H37M-15-19L-18 27M15-19L18 27M-8 20Q-12 4 0-8Q13 9 8 20Z'),
 leaf:path('M-35 37Q-49-31 40-42Q48 36-35 37ZM-35 37L31-33M-21 19L-22-8M-6 3L18 4M6-12L8-30'),
 leash:path('M-34-29Q-34-49-14-43Q3-31-14-21Q-29-9-8 5Q27 27 32 43')+circle(34,44,7),
 lever:path('M-30 36H30L12 13H-12ZM0 15L25-33')+circle(28,-39,9),
 lift:rect(-28,-32,56,66,3)+path('M0-32V-49M-20 23H20M-43-17V18M-48-10L-43-18-38-10M38 10L43 18 48 10M43-17V18'),
 lighthouse:path('M-28 42L-18-26H18L28 42ZM-22 12H22M-18-12H18M-21-27V-40H21V-27M-26-41L0-53 26-41M-30-34L-49-43M30-34L49-43'),
 lightning:path('M4-47L-32 5H-7L-17 47 34-12H9L25-47Z'),
 lock:rect(-34,-7,68,50,6)+path('M-23-7V-26Q0-55 23-26V-7')+circle(0,12,6)+path('M0 18V29'),
 magnifier:circle(-9,-10,28)+path('M12 12L43 43M-25-17Q-21-29-8-29'),
 map:path('M-45-32L-15-42 15-32 45-42V30L15 40-15 30-45 40ZM-15-42V30M15-32V40M-34 12Q-17-20 0 5T32-7M28-15L38-4M38-15L28-4'),
 medal:path('M-29-44L-6-10H7L-8-44ZM8-44L-5-10 17-5 33-44Z')+circle(0,18,26)+circle(0,18,18),
 megaphone:path('M-43-10H-19L31-37V37L-19 10H-43ZM-16 12L-8 35H4L-1 19M40-17L50-22M41 0H53M40 17L50 22'),
 mirror:'<ellipse cx="0" cy="-10" rx="29" ry="37"/>'+path('M-8 27V47H8V27M-15-26L5-39M-18-10L16-32'),
 moon:path('M29-35A43 43 0 1 0 34 31A36 36 0 0 1 29-35Z'),
 moss:path('M-44 28Q-51 4-29 4Q-33-22-10-17Q8-39 24-15Q49-19 42 8Q58 26 38 36H-35ZM-31 17L-24 7M-6 12V-1M20 19L27 8M-8 30L0 21'),
 moth:path('M0-18C-41-48-54-5-6 2C-48 24-24 49 0 21C24 49 48 24 6 2C54-5 41-48 0-18ZM0-22V29M-7-34L0-21 7-34'),
 mountain:path('M-49 38L-6-43 48 38ZM-25-7L-11 0-2-16 16-9M14-19L29-40 57 38'),
 mushroom:path('M-9 0L-13 40Q0 49 13 40L9 0M-45 0Q-41-46 0-46Q41-46 45 0Z')+circle(-20,-17,6)+circle(5,-28,7)+circle(26,-11,4),
 nest:path('M-45 6Q-44 43 0 43Q44 43 45 6M-42 10Q0-17 42 10Q0 34-42 10ZM-39 24L23 37M-23 39L39 19M-40 14L35 29'),
 paper:path('M-32-44H14L32-25V44H-32ZM14-44V-25H32M-20-10H20M-20 4H20M-20 18H12M-20 32H19'),
 parachute:path('M-44-5A44 44 0 0 1 44-5Q28-14 15-4Q0-14-15-4Q-28-14-44-5ZM-44-5L-8 39M44-5L8 39M-15-4L-4 39M15-4L4 39M-8 39H8M-15-4Q-15-35 0-48Q15-35 15-4'),
 pause:rect(-30,-40,20,80,3)+rect(10,-40,20,80,3),
 pebble:path('M-41 22Q-49-5-21-22Q8-41 34-13Q55 10 32 30Q-8 43-41 22ZM-26-7L-7-17 14-12'),
 pedestal:path('M-35-34H35V-21H18V30H40V43H-40V30H-18V-21H-35ZM-11-17V25M10-17V25'),
 pencil:path('M-35 24L19-40 38-23-16 41-40 48ZM19-40L38-23M-28 17L-9 34M-16 41L-35 24M-20 23L30-31'),
 pillow:path('M-40-32Q0-22 40-32Q30 0 40 32Q0 22-40 32Q-30 0-40-32ZM-30-20L-24-14M27 20L21 14'),
 planet:circle(0,0,32)+'<ellipse cx="0" cy="0" rx="52" ry="13" transform="rotate(-27)"/>',
 pole:path('M0-45V45M-22 45H22M-3-38H23V-20H-3M5-31H15'),
 portal:'<ellipse cx="0" cy="0" rx="34" ry="47"/><ellipse cx="0" cy="0" rx="24" ry="36"/><ellipse cx="0" cy="0" rx="13" ry="22"/>',
 puddle:path('M-45 5Q-37-14-17-10Q0-28 21-10Q51-9 43 14Q20 30-12 22Q-47 25-45 5ZM-22 4Q2-4 24 6'),
 pump:path('M-14-27H14V35H-14ZM0-27V-44M-20-44H20M-24 40H24M14 21Q42 8 40-18'),
 question:path('M-24-25Q-23-48 2-44Q35-43 26-17Q19-7 1-3V14')+circle(1,35,5),
 rail:path('M-36-45L-23 45M36-45L23 45M-42-31H42M-39-12H39M-36 8H36M-33 29H33'),
 railing:path('M-46-20H46M-46 34H46M-37-30V42M-12-20V34M13-20V34M38-30V42'),
 rain:[[-30,-30],[3,-39],[32,-22],[-25,15],[10,12],[37,28]].map(([x,y])=>path(`M${x} ${y}l-8 16`)).join(''),
 rainbow:[43,32,21].map(r=>`<path d="M${-r} 26A${r} ${r} 0 0 1 ${r} 26" fill="none"/>`).join(''),
 receipt:path('M-29-43L-18-37-6-43 6-37 18-43 29-37V43L18 37 6 43-6 37-18 43-29 37ZM-19-20H19M-19-5H19M-19 10H9M-19 25H19'),
 ribbon:path('M-38-18Q0 1 38-18V15Q0 35-38 15ZM-38-9L-49-15-45 3-49 19-38 13M38-9L49-15 45 3 49 19 38 13'),
 road:path('M-38 47Q29 10-5-8Q-30-27 9-47M7 47Q53 4 21-15Q-6-30 29-47M-14 47L-1 34M10 19L15 8M12-7L4-16M1-27L9-36'),
 rug:path('M-42-28H42V28H-42ZM-32-18H32V18H-32M-46-21H-55M46-21H55M-46-7H-55M46-7H55M-46 7H-55M46 7H55M-46 21H-55M46 21H55'),
 ruler:rect(-45,-14,90,28,2)+path('M-33-14V0M-21-14V-5M-9-14V0M3-14V-5M15-14V0M27-14V-5M39-14V0'),
 scarf:path('M-38-30Q0-15 38-30V-7L12-3 25 39 3 45-10-5Q-28-7-38-8ZM3 36L22 30M7 43L10 50M15 41L18 48'),
 screwdriver:path('M-34 43L-9 12M-9 12L-14 6 16-34Q29-49 39-35Q46-24 33-12L1 18ZM10-12L25-28'),
 scroll:path('M-32-34Q-46-49-46-25Q-46-18-32-18V29Q-22 44 28 36Q49 45 44 24H30V-34ZM30 24V35M-23-18H20M-23-3H20M-23 12H12'),
 seal:circle(0,0,35)+circle(0,0,25)+path('M-13 0L-3 12 18-14M-23 29L-34 48-14 39M23 29L34 48 14 39'),
 shadow:'<ellipse cx="0" cy="15" rx="46" ry="14" fill="currentColor" opacity=".25"/>',
 shell:path('M0 39Q-54 9-42-23Q-30-45 0-43Q30-45 42-23Q54 9 0 39ZM0 39V-40M0 39L-28-31M0 39L28-31M0 39L-43-9M0 39L43-9'),
 shield:path('M0-43Q22-28 38-31V7Q35 27 0 45Q-35 27-38 7V-31Q-22-28 0-43ZM0-27V27M-21-1H21'),
 sign:path('M-38-34H25L43-17 25 0H-38ZM0 0V45M-20-17H23'),
 snail:path('M-42 30H30Q46 25 38 10L33-5M28 17L23-3M-42 30Q-43 14-24 13')+circle(-10,1,26)+path('M-20 6Q-30-14-7-16Q13-17 9 4Q1 19-10 6Q-13-3-3-2'),
 snowglobe:circle(0,-8,36)+path('M-24 20L-35 43H35L24 20M-17 12L0-18 18 12ZM-20-18H-18M20-12H22'),
 sock:path('M-22-44H12V4H30Q48 15 31 33L8 44Q-14 50-23 27ZM-22-31H12M-21-20H12M-20 21L7 9'),
 solar:path('M-37-31H37L44 19H-44ZM-13-31L-15 19M13-31L15 19M-41-6H41M0 20V43M-24 43H24'),
 spike:path('M-47 35L-29-24-9 35 10-42 29 35 43-17 53 35Z'),
 spoon:'<ellipse cx="0" cy="-25" rx="17" ry="24"/>'+path('M-4-1L-6 43Q0 51 6 43L4-1'),
 spring:path('M-30-38H20Q46-30 18-22L-20-12Q-45-5-18 3L20 13Q45 20 18 28L-20 38H30'),
 sprout:path('M0 40V-7Q-42-8-29-31Q0-33 0-7Q5-43 35-34Q39-9 0-7M-17 40H18'),
 stairs:path('M-45 40V15H-18V-10H9V-35H40V40Z'),
 stapler:path('M-42 26H42V36H-42ZM-40 17L32-25 42-8-34 32ZM-29 7L26-25M-40 24V32'),
 star:path('M0-44L12-13 45-13 19 8 29 41 0 21-29 41-19 8-45-13-12-13Z'),
 suitcase:rect(-43,-27,86,65,7)+path('M-15-27V-40H15V-27M-23-27V38M23-27V38M-45 3H45'),
 sun:circle(0,0,25)+path('M0-35V-49M0 35V49M35 0H49M-35 0H-49M25 25L36 36M-25-25L-36-36M25-25L36-36M-25 25L-36 36'),
 switch:rect(-31,-42,62,84,5)+rect(-18,-25,36,50,4)+path('M-16 5H16M0-14V-5'),
 tap:path('M-41 4H-17V-13H11V4H32Q43 4 43 17V29H26V21H-12V35H-40ZM-4-13V-30M-22-30H17M-4-40V-23'),
 target:circle(0,0,43)+circle(0,0,29)+circle(0,0,15)+circle(0,0,3),
 teacup:path('M-37-13H26V10Q22 38-6 38Q-33 38-37 10ZM26-8Q53-15 48 8Q44 21 26 17M-42 43H36M-18-26Q-29-35-18-44M4-26Q-7-35 4-44'),
 telephone:path('M-34 12L-19-5H20L35 12 41 35H-41ZM-38-14Q-46-45 0-43Q46-45 38-14L21-19V-28Q0-35-21-28V-19Z')+circle(0,15,13),
 telescope:path('M-43-28L32-43 40-13-35 2ZM-26-32L-18-2M23-40L30-11M0-5L-29 44M0-5L29 44M0-5V44'),
 tent:path('M-45 35L0-43 45 35ZM0-43L25 35H-24ZM0-17L-10 35H11Z'),
 toast:path('M-31-18Q-50-31-30-42Q0-55 30-42Q50-31 31-18V35Q0 44-31 35ZM-20-13V26Q0 32 20 26V-13'),
 tree:path('M-6 42V8Q-44 22-40-5Q-54-30-24-32Q-15-56 9-40Q38-51 40-23Q56 0 31 13Q20 23 7 9V42M-20 43H21'),
 tub:path('M-43-8H43L33 29Q0 43-33 29ZM-30 31L-34 45M30 31L34 45M-32-8V-32Q-30-49-14-40V-31'),
 umbrella:path('M-46-9Q-40-47 0-47Q40-47 46-9Q28-20 15-7Q0-20-15-7Q-28-20-46-9ZM0-47V34Q-2 51-18 40M-15-7Q-17-34 0-47Q17-34 15-7'),
 volcano:path('M-49 39L-17-26H17L49 39ZM-17-26L0-17 17-26M-8-35Q-30-44-12-50M12-35Q35-43 18-53'),
 wall:rect(-45,-35,90,76)+path('M-45-10H45M-45 15H45M-20-35V-10M20-35V-10M0-10V15M-20 15V41M20 15V41'),
 wateringcan:path('M-30-7H20V35H-30ZM20 8L44-11 49-2 20 24M-30 0Q-54-7-48 21Q-43 31-30 23M-21-7Q-21-35 7-27L15-7M40-18L53-7'),
 wave:path('M-47 10Q-28-17-10 10Q9 38 28 10Q42-5 51 3M-44 28Q-27 12-9 28Q10 44 30 28'),
 wheel:circle(0,0,43)+circle(0,0,8)+path('M0-42V-8M0 8V42M-42 0H-8M8 0H42M-30-30L-6-6M6 6L30 30M30-30L6-6M-6 6L-30 30'),
 wind:path('M-47-17H20Q46-17 36-36Q25-48 17-32M-47 1H38Q58 1 47 18Q34 29 28 15M-47 20H0Q20 20 10 40Q-1 51-8 35'),
 windmill:path('M-17 43L-9-3H9L17 43ZM0-5L-10-43 4-48 10-7 46-17 49-3 10 4 20 39 6 44-4 6-40 16-45 2-7-7Z'),
 wood:path('M-40-19L39-34 46 12-32 30Z')+circle(-35,6,19)+circle(-35,6,9)+path('M-17-12L35-23M-14 9L40-2'),
 zipper:path('M-15-44V44M15-44V44M-11-36H4M-4-26H11M-11-16H4M-4-6H11M-11 4H4M-4 14H11M-11 24H4M-4 34H11')
};
export const PROP_NAMES=Object.freeze(Object.keys(shapes));
const INK='#284a45',ORANGE='#d47b48',PAPER='#f5eedb',MOSS='#b9ca9c';
export function prop(name,x,y,scale=1,angle=0,fill=PAPER){if(!shapes[name])throw new Error(`Unknown illustration: ${name}`);return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</g>`;}
function owl(x,y,size=1,pose='stand'){
 const tilt={bow:16,peek:-12,float:-14,sleep:14,balance:-9,jump:-15,walk:8}[pose]||0;
 const left={reach:'M-27 5Q-57-5-42-55',lift:'M-27 5Q-55-25-40-48',wave:'M-27 5Q-63-10-48-40',jump:'M-27 5Q-63-23-50-35',float:'M-27 5Q-64-12-57-27',balance:'M-27 5L-58-14',guard:'M-27 5L-51 29',hug:'M-28 5Q-40 30-4 22',read:'M-28 5Q-36 24-3 24'}[pose]||'M-27 5Q-49 25-29 32';
 const right={point:'M27 5L66-25',lecture:'M27 5L60-30',draw:'M27 5L58 20',reach:'M27 5L50-50',lift:'M27 5Q55-25 40-48',jump:'M27 5L57-35',float:'M27 5L61-25',balance:'M27 5L60-14',hug:'M28 5Q40 30 4 22',read:'M28 5Q36 24 3 24'}[pose]||'M27 5Q49 25 29 32';
 return `<g transform="translate(${x} ${y}) scale(${size}) rotate(${tilt})" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="0" cy="53" rx="39" ry="7" fill="${INK}" opacity=".12"/><path d="M-30-16L-32-44-14-31Q0-37 14-31L32-44 30-16" fill="${ORANGE}"/><ellipse cy="8" rx="32" ry="42" fill="${ORANGE}"/><path d="${left}" fill="none" stroke="${ORANGE}" stroke-width="14"/><path d="${right}" fill="none" stroke="${ORANGE}" stroke-width="14"/><ellipse cx="-12" cy="-6" rx="18" ry="22" fill="${PAPER}"/><ellipse cx="12" cy="-6" rx="18" ry="22" fill="${PAPER}"/><g fill="none"><circle cx="-13" cy="-8" r="14"/><circle cx="13" cy="-8" r="14"/><path d="M-1-8H1M-27-11L-34-14M27-11L34-14"/></g>${pose==='sleep'?'<path d="M-19-7Q-13 0-7-7M7-7Q13 0 19-7" fill="none"/>':'<circle cx="-10" cy="-7" r="3"/><circle cx="16" cy="-7" r="3"/>'}<path d="M-5 8H5L0 15Z" fill="${INK}"/><path d="M-15 47L-17 56M15 47L18 56M-23 56H-10M10 56H24" fill="none"/><path d="M-26 27L-11 31-14 40-29 36Z" fill="${PAPER}" stroke-width="1"/><path d="M-23 31L-17 33" stroke-width="1"/></g>`;
}
export function wrap(text,max=44){const lines=[];let line='';for(const word of String(text).split(/\s+/)){if(line&&line.length+word.length+1>max){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines;}
function textLines(text,x,y,{size=26,max=48,leading=1.35,anchor='middle',font='Georgia,serif',fill=INK}={}){return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${font}" font-size="${size}" fill="${fill}">${wrap(text,max).map((line,i)=>`<tspan x="${x}" dy="${i?size*leading:0}">${escapeXML(line)}</tspan>`).join('')}</text>`;}
function stars(){return [[90,300],[790,280],[710,470],[160,550],[470,300],[660,660]].map(([x,y])=>`<path d="M${x-5} ${y}h10m-5-5v10" stroke="${MOSS}" stroke-width="2"/>`).join('');}
export function renderGift(gift){
 const {category,prop:main,companion,pose}=gift;
 let scene='',captionY=865;
 const ground=`<path d="M100 760Q280 702 440 747T800 755" fill="none" stroke="${INK}" stroke-width="2" opacity=".4"/>`;
 if(category==='certificate'){
  scene=`<rect x="75" y="265" width="750" height="525" rx="160" fill="#e6e6cd"/><path d="M140 650Q80 450 190 340M760 650Q820 450 710 340" fill="none" stroke="${INK}" stroke-width="3"/>${[-1,1].map(s=>[0,1,2,3,4].map(i=>`<ellipse cx="${450+s*(308-i*10)}" cy="${390+i*47}" rx="12" ry="28" transform="rotate(${s*35} ${450+s*(308-i*10)} ${390+i*47})" fill="${MOSS}"/>`).join('')).join('')}${prop(main,455,445,1.8,-9)}${owl(350,640,1.5,pose)}${prop(companion,590,650,1.05,9)}${prop('seal',695,765,.55)}${textLines('THE SOCIETY OF TRYING ANYWAY',450,815,{size:16,max:50,font:'monospace'})}`;
 }else if(category==='art'){
  scene=`<rect x="70" y="255" width="760" height="550" rx="6" fill="${INK}"/>${stars()}<path d="M70 700Q240 560 420 710T830 650V805H70Z" fill="#45665b"/><path d="M70 750Q400 670 830 740V805H70Z" fill="#81987c"/>${prop(main,575,460,2.2,-8,MOSS)}${owl(330,660,1.9,pose)}${prop(companion,600,700,1.3,8)}${textLines('A SMALL SCENE, KEPT FOR NO REASON.',450,830,{size:14,max:50,font:'monospace'})}`;
 }else if(category==='invention'){
  scene=`<rect x="70" y="260" width="760" height="540" rx="4" fill="#e1e6dd"/>${Array.from({length:14},(_,i)=>`<path d="M${90+i*52} 270V790M80 ${280+i*36}H820" stroke="#91a699" opacity=".25"/>`).join('')}${prop(main,350,480,2.05,-15)}${prop(companion,600,530,1.5,14)}<path d="M410 440Q570 350 610 445M604 428L610 445 626 438M250 650H650M250 638V662M650 638V662" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="8 7"/>${owl(185,710,1.05,pose)}${textLines('FIG. A / CONFIDENTLY UNNECESSARY',500,705,{size:16,max:40,font:'monospace'})}${textLines('NOT PATENTED. NOT PARTICULARLY USEFUL.',500,739,{size:13,max:44,font:'monospace'})}`;
 }else if(category==='title'){
  scene=`<path d="M450 270Q600 330 720 310V550Q710 700 450 800Q190 700 180 550V310Q300 330 450 270Z" fill="#dfe4cb" stroke="${INK}" stroke-width="4"/><path d="M450 290V757M197 550H702" stroke="${INK}" opacity=".3"/>${prop(main,325,440,1.45,-12)}${prop(companion,570,440,1.45,12)}${owl(450,625,1.8,pose)}${prop('ribbon',450,780,2.4)}${textLines('JURISDICTION: ENTIRELY IMAGINARY',450,790,{size:14,max:42,font:'monospace'})}`;
 }else if(category==='comic'){
  const panels=gift.caption.split(' / ');
  scene=panels.map((line,i)=>{const y=265+i*207;return `<g><rect x="70" y="${y}" width="760" height="190" rx="5" fill="${i===2?'#dfe6cf':'#ebe7d5'}" stroke="${INK}" stroke-width="2"/>${textLines(String(i+1),95,y+29,{size:16,font:'monospace'})}${owl(180+i*22,y+113,.82,i===0?'stand':i===1?pose:'sit')}${prop(i===0?main:companion,340,y+106,.85,i===1?-17:8)}${i===2?prop(main,263,y+145,.33):''}${textLines(line,465,y+73,{size:25,max:23,anchor:'start',font:'Arial,sans-serif'})}</g>`;}).join('');captionY=980;
 }else if(category==='postcard'){
  scene=`<rect x="70" y="265" width="760" height="535" fill="#dfe5cf"/><circle cx="650" cy="375" r="65" fill="#e8bd7a"/><path d="M70 610L200 430 350 625 540 470 830 610V800H70Z" fill="#a5b69a"/><path d="M70 720Q240 610 450 715T830 670V800H70Z" fill="#648377"/>${prop(main,370,490,2.5,-9)}${prop(main,700,650,.65,14)}${prop(companion,205,675,1.15,-8)}${owl(520,698,1.2,pose)}<rect x="705" y="290" width="90" height="105" fill="${PAPER}" stroke="${INK}" stroke-dasharray="4 5"/>${owl(750,345,.42,'wave')}<circle cx="700" cy="370" r="44" fill="none" stroke="${INK}" stroke-width="2" opacity=".6"/><path d="M640 355H775M640 368H775M640 381H775" stroke="${INK}" opacity=".3"/>${textLines('POSTED FROM SOMEWHERE IMPOSSIBLE',450,833,{size:15,max:48,font:'monospace'})}`;
 }else throw new Error('Unknown collectible category');
 const titleLines=wrap(gift.title,31);const titleSize=titleLines.length>2?33:39;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1120" viewBox="0 0 900 1120" role="img" aria-labelledby="giftTitle giftDesc"><title id="giftTitle">${escapeXML(gift.title)}</title><desc id="giftDesc">${escapeXML(gift.caption)} Original illustration of Miwl with ${escapeXML(main)} and ${escapeXML(companion)}.</desc><rect width="900" height="1120" fill="${PAPER}"/><rect x="26" y="26" width="848" height="1068" rx="4" fill="none" stroke="${INK}" stroke-width="2"/><path d="M55 70H240M660 70H845" stroke="${INK}" opacity=".4"/>${textLines('ONE MORE TRY / MIWL’S CABINET',450,77,{size:15,font:'monospace'})}${textLines(CATEGORIES[category].toUpperCase(),450,116,{size:14,max:60,font:'monospace'})}${textLines(gift.title,450,170,{size:titleSize,max:31,leading:1.16})}${scene}${category!=='comic'?textLines(gift.caption,450,captionY,{size:26,max:51,leading:1.4}):textLines('THREE PANELS. ONE QUESTIONABLE PLAN.',450,captionY,{size:16,max:50,font:'monospace'})}<path d="M120 1015H780" stroke="${INK}" opacity=".35"/>${textLines('A FICTIONAL COLLECTIBLE • NO REAL-WORLD PERKS',450,1043,{size:14,max:60,font:'monospace'})}${textLines(`${gift.id.toUpperCase()}  /  300 SMALL REASONS TO TRY AGAIN`,450,1070,{size:13,max:65,font:'monospace'})}</svg>`;
}
