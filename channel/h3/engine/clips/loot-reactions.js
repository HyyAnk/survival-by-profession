import { action } from "./loot-pose.js";

const reach = {lean:.23,look:.24,R:[-.12,1.29,.42],L:[.21,1.28,.38]};
const pause = {...reach,gaze:-.74,look:-.13,turn:-.21,R:[-.13,1.29,.41]};
const cradle = {look:.28,R:[-.13,1.17,.34],L:[.145,1.15,.33]};
const flinch = {height:.788,lean:-.09,look:.02,turn:.17,R:[-.247,1.29,.31],L:[.255,1.277,.255]};
const check = {...cradle,look:.15,R:[-.054,1.332,.329],L:[.066,1.292,.336]};
export const REACTION_CLIPS = [
  action("loot_watch","Vừa tìm vừa cảnh giới",2.48,[
    [0],[.22,reach],[.38,pause],[.58,{...reach,R:[.022,1.12,.389]}],
    [.76,{...reach,turn:.18,gaze:.71,look:-.17}],[1,reach]]),
  action("loot_listen","Khựng lại nghe động",1.87,[
    [0,reach],[.14,{...reach,R:[-.076,1.304,.443]}],[.27,pause],
    [.64,{...pause,gaze:-.79,roll:.038}],[.845,{...pause,look:-.08}],[1,reach]],{expr:"grim"}),
  action("loot_hurry","Vội gom đồ",1.51,[
    [0],[.21,reach],[.39,{...cradle,turn:.18}],[.57,{...reach,L:[.225,1.112,.462],turn:-.134}],
    [.75,{...cradle,lean:.32}],[1,{...cradle,gaze:.49,look:-.09}]],{expr:"panic"}),
  action("loot_choose","Phân vân giữa hai món",2.28,[
    [0,cradle],[.22,{...cradle,gaze:.31,L:[.201,1.283,.333]}],
    [.51,{...cradle,gaze:-.355,R:[-.187,1.282,.34]}],[.73,{...cradle,gaze:.24}],[1,check]]),
  action("loot_examine","Xem kỹ món đồ",2.16,[
    [0,cradle],[.32,check],[.55,{...check,gaze:.16,roll:-.07,R:[.021,1.325,.346]}],
    [.74,{...check,gaze:-.103,R:[-.088,1.345,.342]}],[1,cradle]]),
  action("loot_full","Túi đã đầy",1.98,[
    [0,cradle],[.28,{...reach,R:[.019,1.008,.316]}],[.45,{...reach,R:[-.02,1.049,.32]}],
    [.65,{...reach,R:[.018,1.006,.315]}],[1,{...cradle,look:.38,roll:.06}]],{expr:"grim"}),
  action("loot_disappointed","Thất vọng vì tủ trống",2.37,[
    [0,reach],[.27,{...reach,gaze:.257}],[.46,{...reach,gaze:-.282}],
    [.71,{lean:.29,look:.39,height:.82}],[1,{lean:.173,look:.31}]],{expr:"sad"}),
  action("loot_fumble","Giật mình làm rơi đồ",1.86,[
    [0,cradle],[.19,cradle],[.34,flinch],[.45,{...flinch,R:[-.316,1.344,.262]}],
    [.69,{lean:.33,look:.44,gaze:-.27,R:[-.218,.876,.386]}],[1,{lean:.23,look:.43}]],
    {expr:"panic",release:{u:.34,hand:"R"},hands:[[0,{R:"grip"}],[.34,"spread"],[.62,"open"]]}),
];
