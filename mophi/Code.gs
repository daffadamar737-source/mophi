/************************************************
 MOPHI — Monitoring Pending Hasil Inspeksi
 Perwakilan PLN Jawa Timur
 Data: Sheet GTT & SUTRSUTM
 setupAll() menambahkan kolom Status UP3, Status Pusertif, Link Drive
************************************************/

/*──────────── CONFIG ────────────*/
const SPREADSHEET_ID  = "1oqeGeE7RR-_ZjK65unVSXKEWVkbmXcqYQ5sIAJUNhzg";
const FONNTE_TOKEN    = "ISI_TOKEN_FONNTE_ANDA";
const WA_PUSERTIF     = "ISI_ID_GRUP_PUSERTIF";
const WA_UP3          = "ISI_ID_GRUP_UP3";
const APP_URL         = "https://script.google.com/macros/s/AKfycbzEhJzMFLlFkEz3ZTlvKB_4JXhZVM8-ykuhAx0xx-LRPCwmh9B7Ogrv4T_W7W3gm1mv/exec";
const START_HOUR      = 7;
const END_HOUR        = 16;
const SHEET_HISTORY   = "HISTORY";
const REMINDER_DAYS   = 7;
const PAGE_SIZE       = 300;

// Kolom yang ditambahkan otomatis oleh setupAll()
const COL_STATUS_UP3      = "Status UP3";
const COL_STATUS_PUSERTIF = "Status Pusertif";
const COL_LINK_DRIVE      = "Link Drive";

// Header asli di spreadsheet
const HDR = {
  USER:            "user",
  TIMESTAMP:       "timestamp",
  NAMA_INSTALASI:  "nama instalasi",
  NAMA_TT:         "nama tt",
  NO_GTT:          "no gtt",
  PENYULANG:       "penyulang",
  JENIS:           "jenis",             // SUTRSUTM: SUTR=JTR, SUTM=JTM
  WIL_ULP:         "wilayah ulp",
  WIL_UP3:         "wilayah up3",
  TGL_INSPEKSI:    "tanggal inspeksi",
  GARDU_INDUK:     "gardu induk",
  SCORE:           "score",
  // Koordinat
  KOORD_GTT:       "titik koordinat",   // GTT: kolom tunggal
  KOORD_P1:        "koordinat pending 1",
  KOORD_P2:        "koordinat pending 2",
  KOORD_P3:        "koordinat pending 3",
  KOORD_P4:        "koordinat pending 4",
  KOORD_P5:        "koordinat pending 5",
  // Keterangan
  HASIL_INSPEKSI:  "hasil inspeksi",    // GTT
  STATUS_ITEM:     "status item",       // SUTRSUTM
  CATATAN:         "catatan/pending items"
};

/*──────────── WEB APP ────────────*/
// doGet: melayani React app (dari Vercel) atau index.html lama
function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action) return _handleAction(e.parameter);
  // Fallback: serve index.html (untuk deploy lama)
  try {
    var out = HtmlService.createHtmlOutputFromFile("index");
    out.setTitle("MOPHI — Monitoring Pending Hasil Inspeksi");
    out.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    return out;
  } catch(err) { return HtmlService.createHtmlOutput("<h2>Error: "+err.message+"</h2>"); }
}

// doPost: menerima mutation dari React app
function doPost(e) {
  var params = e && e.parameter ? e.parameter : {};
  return _handleAction(params);
}

function _handleAction(p) {
  var action = p.action || '';
  var result = {};
  try {
    if      (action === 'getCC')       result = getCommandCenterData();
    else if (action === 'getSummary')  result = getSummary();
    else if (action === 'getGtt')      result = getGttData(parseInt(p.page)||1);
    else if (action === 'getSutrsutm') result = getSutrsutmData(parseInt(p.page)||1);
    else if (action === 'getHistory')  result = getHistoryCC(p.sheetName, p.namaInstalasi);
    else if (action === 'updateStatus')
      result = updateCCStatus(p.sheetName, parseInt(p.rowIndex), p.colName, p.newValue);
    else if (action === 'updateLinkDrive')
      result = updateCCLinkDrive(p.sheetName, parseInt(p.rowIndex), p.newLink);
    else result = { success: false, error: 'Unknown action: '+action };
  } catch(e) {
    result = { success: false, error: e.message };
  }
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

/*──────────── HELPERS ────────────*/
function buildColMap(sheet) {
  var h = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0];
  var m = {};
  h.forEach(function(v,i){ if(v) m[String(v).trim().toLowerCase()]=i; });
  return m;
}
function g_(map,key){ var i=map[key.toLowerCase()]; return i!==undefined?i:-1; }
function nowWIB(){ return Utilities.formatDate(new Date(),"Asia/Jakarta","dd MMM yyyy, HH:mm")+" WIB"; }
function resolveJenis(sn, rawJenis) {
  if (sn==="GTT") return "Gardu";
  var j=String(rawJenis||"").toUpperCase().trim();
  if(j==="SUTR") return "JTR";
  if(j==="SUTM") return "JTM";
  return rawJenis||"JTM";
}

/*──────────── COMMAND CENTER DATA ────────────*/
function getCommandCenterData() {
  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var result=[], ctr=1;

    ["GTT","SUTRSUTM"].forEach(function(sn){
      var sheet=ss.getSheetByName(sn);
      if(!sheet) return;
      var lr=sheet.getLastRow(); if(lr<2) return;
      var lc=sheet.getLastColumn();
      var map=buildColMap(sheet);
      var vals=sheet.getRange(2,1,lr-1,lc).getValues();

      vals.forEach(function(row,idx){
        var nama=row[g_(map,HDR.NAMA_INSTALASI)]||"";
        var ts  =row[g_(map,HDR.TIMESTAMP)]||"";
        if(!nama&&!ts) return;

        var jenis=resolveJenis(sn, sn==="GTT"?"":row[g_(map,HDR.JENIS)]||"");
        var noGtt=jenis==="JTM"?"":String(row[g_(map,HDR.NO_GTT)]||"");

        // Koordinat
        var koordinat="";
        if(sn==="GTT"){
          koordinat=String(row[g_(map,HDR.KOORD_GTT)]||"").trim();
        } else {
          var parts=[];
          [HDR.KOORD_P1,HDR.KOORD_P2,HDR.KOORD_P3,HDR.KOORD_P4,HDR.KOORD_P5].forEach(function(k,i){
            var v=String(row[g_(map,k)]||"").trim();
            if(v) parts.push("P"+(i+1)+": "+v);
          });
          koordinat=parts.join("\n");
        }

        // Keterangan (read-only dari sheet)
        var keterangan=sn==="GTT"
          ?String(row[g_(map,HDR.HASIL_INSPEKSI)]||"").trim()
          :String(row[g_(map,HDR.STATUS_ITEM)]||"").trim();

        // User email (siapa yang mengisi/mengubah via AppSheet)
        var userEmail=String(row[g_(map,HDR.USER)]||"").trim();

        // Kolom tambahan
        var iUp3 =g_(map,COL_STATUS_UP3.toLowerCase());
        var iPus =g_(map,COL_STATUS_PUSERTIF.toLowerCase());
        var iLink=g_(map,COL_LINK_DRIVE.toLowerCase());

        result.push({
          rowIndex:      idx+2,
          sheetName:     sn,
          no:            ctr++,
          jenis:         jenis,
          namaInstalasi: nama,
          namaTt:        String(row[g_(map,HDR.NAMA_TT)]||""),
          noGtt:         noGtt,
          penyulang:     String(row[g_(map,HDR.PENYULANG)]||""),
          koordinat:     koordinat,
          catatan:       String(row[g_(map,HDR.CATATAN)]||""),
          keterangan:    keterangan,
          userEmail:     userEmail,
          wilUlp:        String(row[g_(map,HDR.WIL_ULP)]||""),
          wilUp3:        String(row[g_(map,HDR.WIL_UP3)]||""),
          tglInspeksi:   String(row[g_(map,HDR.TGL_INSPEKSI)]||""),
          linkDrive:     iLink>=0?String(row[iLink]||""):"",
          statusUp3:     iUp3>=0 ?String(row[iUp3] ||""):"",
          statusPusertif:iPus>=0 ?String(row[iPus] ||""):""
        });
      });
    });

    return {success:true, data:result};
  } catch(e){
    Logger.log("getCommandCenterData error: "+e);
    return {success:false, error:e.message, data:[]};
  }
}

/*──────────── FULL SHEET DATA (D2/D3) ────────────*/
function getFullSheetData(sheetName, page) {
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet=ss.getSheetByName(sheetName);
    if(!sheet) return {success:false, error:"Sheet '"+sheetName+"' tidak ditemukan", data:[], headers:[]};
    var lr=sheet.getLastRow(), lc=sheet.getLastColumn();
    if(lr<2) return {success:true, data:[], headers:[], total:0, page:1, totalPages:1};

    var headers=sheet.getRange(1,1,1,lc).getValues()[0].map(String);
    var pg=parseInt(page)||1;
    var total=lr-1;
    var totalPages=Math.ceil(total/PAGE_SIZE);
    var startRow=(pg-1)*PAGE_SIZE+2;
    var numRows=Math.min(PAGE_SIZE, lr-startRow+1);
    if(numRows<=0) return {success:true, data:[], headers:headers, total:total, page:pg, totalPages:totalPages};

    var vals=sheet.getRange(startRow,1,numRows,lc).getValues();
    var result=[];
    vals.forEach(function(row,i){
      if(!row.some(function(v){return v!=="";} )) return;
      var obj={_rowIndex:startRow+i, _sheetName:sheetName};
      headers.forEach(function(h,hi){ obj[hi]=row[hi]; });
      result.push(obj);
    });
    return {success:true, data:result, headers:headers, total:total, page:pg, totalPages:totalPages};
  } catch(e){
    Logger.log("getFullSheetData ["+sheetName+"] error: "+e);
    return {success:false, error:e.message, data:[], headers:[]};
  }
}
function getGttData(page)      { return getFullSheetData("GTT",page); }
function getSutrsutmData(page) { return getFullSheetData("SUTRSUTM",page); }

/*──────────── UPDATE STATUS ────────────
  Logika:
  UP3 → tidak bisa set "Selesai" sendiri
  Pusertif → "Perlu Perbaikan":
    - UP3 otomatis "Perlu Perbaikan"
    - WA UP3: pesan singkat + bold WARNING upload Drive
    - WA Pusertif: pesan lengkap dengan detail
  Pusertif → "Selesai":
    - UP3 otomatis "Selesai"
    - WA UP3: notif selesai singkat
    - WA Pusertif: pesan lengkap
  Perubahan lain (UP3 berubah selain Selesai):
    - WA Pusertif saja (monitoring real-time)
  Anti-spam: semua perubahan 1 row = 1 pesan gabung
────────────────────────────────────────*/
function updateCCStatus(sheetName, rowIndex, colName, newValue) {
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet=ss.getSheetByName(sheetName);
    if(!sheet) return {success:false, error:"Sheet tidak ditemukan"};

    var map=buildColMap(sheet);
    var iUp3=g_(map,COL_STATUS_UP3.toLowerCase());
    var iPus=g_(map,COL_STATUS_PUSERTIF.toLowerCase());
    if(iUp3<0||iPus<0) return {success:false, error:"Kolom Status belum ada. Jalankan setupAll() dulu."};

    var lc=sheet.getLastColumn();
    var row=sheet.getRange(rowIndex,1,1,lc).getValues()[0];
    var curUp3=String(row[iUp3]||"");
    var curPus=String(row[iPus]||"");
    var updates=[], cascades=[];

    if(colName==="UP3"){
      if(newValue==="Selesai") return {blocked:true, msg:"Hanya Pusertif yang bisa set Selesai"};
      if(curUp3===newValue) return {nochange:true};
      sheet.getRange(rowIndex,iUp3+1).setValue(newValue);
      updates.push({col:"Status UP3", old:curUp3, val:newValue});
    } else if(colName==="Pusertif"){
      if(curPus===newValue) return {nochange:true};
      sheet.getRange(rowIndex,iPus+1).setValue(newValue);
      updates.push({col:"Status Pusertif", old:curPus, val:newValue});

      if(newValue==="Perlu Perbaikan" && curUp3!=="Perlu Perbaikan"){
        sheet.getRange(rowIndex,iUp3+1).setValue("Perlu Perbaikan");
        cascades.push({col:"Status UP3 (otomatis)", old:curUp3, val:"Perlu Perbaikan"});
      }
      if(newValue==="Selesai" && curUp3!=="Selesai"){
        sheet.getRange(rowIndex,iUp3+1).setValue("Selesai");
        cascades.push({col:"Status UP3 (otomatis)", old:curUp3, val:"Selesai"});
      }
    }

    var allUpdates=updates.concat(cascades);
    if(allUpdates.length){
      var nama  =String(row[g_(map,HDR.NAMA_INSTALASI)]||"-");
      var peny  =String(row[g_(map,HDR.PENYULANG)]||"-");
      var noGtt =String(row[g_(map,HDR.NO_GTT)]||"-");
      var ulp   =String(row[g_(map,HDR.WIL_ULP)]||"-");
      var up3   =String(row[g_(map,HDR.WIL_UP3)]||"-");
      var tgl   =String(row[g_(map,HDR.TGL_INSPEKSI)]||"-");
      var jenis =resolveJenis(sheetName, sheetName==="GTT"?"":String(row[g_(map,HDR.JENIS)]||""));
      var iLink =g_(map,COL_LINK_DRIVE.toLowerCase());
      var link  =iLink>=0?String(row[iLink]||""):"";
      var stPusNow=updates.some(function(u){return u.col==="Status Pusertif";})?newValue:curPus;

      writeHistoryCC(sheetName, nama, noGtt, peny, allUpdates);
      _notifyStatus(sheetName, {
        nama:nama, noGtt:noGtt, peny:peny, ulp:ulp, up3:up3,
        tgl:tgl, jenis:jenis, link:link, stPus:stPusNow
      }, colName, newValue, allUpdates);
    }
    return {success:true};
  } catch(e){
    Logger.log("updateCCStatus error: "+e);
    return {success:false, error:e.message};
  }
}

/*──────────── UPDATE LINK DRIVE ────────────
  Setelah upload link:
  - Status UP3 & Pusertif otomatis → "Menunggu Verifikasi"
  - Kirim WA ke UP3 & Pusertif
────────────────────────────────────────────*/
function updateCCLinkDrive(sheetName, rowIndex, newLink) {
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet=ss.getSheetByName(sheetName);
    if(!sheet) return {success:false, error:"Sheet tidak ditemukan"};
    var map=buildColMap(sheet);
    var iLink=g_(map,COL_LINK_DRIVE.toLowerCase());
    if(iLink<0) return {success:false, error:"Kolom Link Drive belum ada. Jalankan setupAll() dulu."};

    var lc=sheet.getLastColumn();
    sheet.getRange(rowIndex,iLink+1).setValue(newLink);

    // Naikkan status keduanya ke Menunggu Verifikasi
    var iUp3=g_(map,COL_STATUS_UP3.toLowerCase());
    var iPus=g_(map,COL_STATUS_PUSERTIF.toLowerCase());
    var row=sheet.getRange(rowIndex,1,1,lc).getValues()[0];
    var curUp3=iUp3>=0?String(row[iUp3]||""):"";
    var curPus=iPus>=0?String(row[iPus]||""):"";
    var updates=[];

    if(iUp3>=0 && curUp3!=="Menunggu Verifikasi"){
      sheet.getRange(rowIndex,iUp3+1).setValue("Menunggu Verifikasi");
      updates.push({col:"Status UP3", old:curUp3, val:"Menunggu Verifikasi"});
    }
    if(iPus>=0 && curPus!=="Menunggu Verifikasi"){
      sheet.getRange(rowIndex,iPus+1).setValue("Menunggu Verifikasi");
      updates.push({col:"Status Pusertif", old:curPus, val:"Menunggu Verifikasi"});
    }

    var nama=String(row[g_(map,HDR.NAMA_INSTALASI)]||"-");
    var peny=String(row[g_(map,HDR.PENYULANG)]||"-");
    var noGtt=String(row[g_(map,HDR.NO_GTT)]||"-");
    var ulp=String(row[g_(map,HDR.WIL_ULP)]||"-");
    var up3=String(row[g_(map,HDR.WIL_UP3)]||"-");
    var tgl=String(row[g_(map,HDR.TGL_INSPEKSI)]||"-");
    var jenis=resolveJenis(sheetName,sheetName==="GTT"?"":String(row[g_(map,HDR.JENIS)]||""));

    if(updates.length) writeHistoryCC(sheetName, nama, noGtt, peny, updates);

    // WA: beritahu kedua grup bahwa link sudah diupload
    var now=nowWIB();
    var info="🏗️ *Nama*      : "+nama+"\n"+
             "🔌 *No GTT*   : "+noGtt+"\n"+
             "📍 *Penyulang*: "+peny+"\n"+
             "🗺️ *ULP*      : "+ulp+"\n"+
             "🏢 *UP3*      : "+up3;
    var msgPusertif="📡 *MOPHI — "+sheetName+"*\n━━━━━━━━━━━━━━━━━━\n"+info+
                    "\n━━━━━━━━━━━━━━━━━━\n📎 *Link Drive diupload oleh UP3*\n"+
                    "🔗 "+newLink+"\n✅ Status → *Menunggu Verifikasi*\n"+
                    "━━━━━━━━━━━━━━━━━━\n🔗 "+APP_URL+"\n📅 "+now;
    var msgUp3="📡 *MOPHI — "+sheetName+"*\n"+info+
               "\n\n📎 Link Drive berhasil diupload.\n✅ Status → *Menunggu Verifikasi*\n📅 "+now;

    _sendOrQueue(WA_PUSERTIF, msgPusertif);
    _sendOrQueue(WA_UP3,      msgUp3);

    return {success:true};
  } catch(e){ return {success:false, error:e.message}; }
}

/*──────────── NOTIFIKASI STATUS ────────────*/
function _notifyStatus(sheetName, info, colName, newValue, allUpdates) {
  try {
    var now=nowWIB();
    var adaPerlu  =allUpdates.some(function(u){return u.val==="Perlu Perbaikan";});
    var adaSelesai=allUpdates.some(function(u){return u.val==="Selesai";});
    var adaVerif  =allUpdates.some(function(u){return u.val==="Menunggu Verifikasi";});

    // Detail perubahan (untuk Pusertif)
    var detail="";
    allUpdates.forEach(function(u){
      detail+="📌 *"+u.col+"*\n   🔄 "+( u.old||"-")+" → ✅ "+u.val+"\n";
    });

    var infoBlock="🏗️ *Nama*      : "+info.nama+"\n"+
                  "🔌 *No GTT*   : "+info.noGtt+"\n"+
                  "📍 *Penyulang*: "+info.peny+"\n"+
                  "🗺️ *ULP*      : "+info.ulp+"\n"+
                  "🏢 *UP3*      : "+info.up3+"\n"+
                  "📅 *Tgl Ins.* : "+info.tgl;

    // ── PESAN PUSERTIF: semua perubahan, lengkap dengan detail ──
    var alertPus=adaPerlu?"⚠️ *PERLU PERBAIKAN — PERHATIAN SEGERA!*":
                 adaSelesai?"✅ *INSTALASI SELESAI!*":
                 adaVerif?"🕐 *MENUNGGU VERIFIKASI*":"📋 *STATUS DIPERBARUI*";
    var msgPusertif="📡 *MOPHI — "+sheetName+"*\n━━━━━━━━━━━━━━━━━━\n"+
                    infoBlock+"\n━━━━━━━━━━━━━━━━━━\n*Detail Perubahan:*\n"+detail+
                    "━━━━━━━━━━━━━━━━━━\n"+alertPus+"\n"+
                    "🔗 "+APP_URL+"\n📅 "+now;
    _sendOrQueue(WA_PUSERTIF, msgPusertif);

    // ── PESAN UP3: hanya saat Perlu Perbaikan atau Selesai, tanpa detail ──
    if(adaPerlu){
      var warnDrive=!info.link
        ?"\n\n⚠️ *SEGERA UPLOAD LINK GOOGLE DRIVE*\n*Bukti perbaikan wajib dilampirkan!*\n🔗 "+APP_URL
        :"";
      var msgUp3Perlu="📡 *MOPHI — "+sheetName+"*\n━━━━━━━━━━━━━━━━━━\n"+
                      infoBlock+"\n━━━━━━━━━━━━━━━━━━\n"+
                      "🔴 *STATUS: PERLU PERBAIKAN*\n"+
                      "Instalasi ini memerlukan tindakan segera."+warnDrive+
                      "\n━━━━━━━━━━━━━━━━━━\n📅 "+now;
      _sendOrQueue(WA_UP3, msgUp3Perlu);
    } else if(adaSelesai){
      var msgUp3Selesai="📡 *MOPHI — "+sheetName+"*\n"+
                        infoBlock+"\n\n✅ *STATUS: SELESAI*\n"+
                        "Inspeksi dinyatakan selesai oleh Pusertif.\n📅 "+now;
      _sendOrQueue(WA_UP3, msgUp3Selesai);
    }
    // adaVerif & perubahan UP3 lain → tidak kirim ke UP3
  } catch(e){ Logger.log("_notifyStatus error: "+e); }
}

function _sendOrQueue(target, text) {
  var h=parseInt(Utilities.formatDate(new Date(),"Asia/Jakarta","HH"));
  if(h>=START_HOUR && h<END_HOUR){
    sendMessage(target,text);
  } else {
    PropertiesService.getScriptProperties().setProperty(
      "queue_"+target+"_"+new Date().getTime(),
      JSON.stringify({target:target,text:text})
    );
  }
}

function sendDelayedRecap(){
  var props=PropertiesService.getScriptProperties().getProperties();
  var keys=Object.keys(props).filter(function(k){return k.indexOf("queue_")===0;});
  if(!keys.length) return;
  var byTarget={};
  keys.forEach(function(k){
    var item=JSON.parse(props[k]);
    if(!byTarget[item.target]) byTarget[item.target]=[];
    byTarget[item.target].push(item.text);
    PropertiesService.getScriptProperties().deleteProperty(k);
  });
  Object.keys(byTarget).forEach(function(t){
    sendMessage(t,"📬 *RECAP NOTIFIKASI SEMALAM*\n━━━━━━━━━━━━━━━━━━\n"+
      byTarget[t].join("\n━━━━━━━━━━━━━━━━━━\n")+"\n\n📅 "+nowWIB());
  });
}

/*──────────── SUMMARY ────────────*/
function getSummary(){
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID), result={};
    ["GTT","SUTRSUTM"].forEach(function(sn){
      var sheet=ss.getSheetByName(sn);
      if(!sheet){result[sn]={total:0,perlu:0,verif:0,selesai:0};return;}
      var lr=sheet.getLastRow();
      if(lr<2){result[sn]={total:0,perlu:0,verif:0,selesai:0};return;}
      var map=buildColMap(sheet);
      var iNama=g_(map,HDR.NAMA_INSTALASI), iPus=g_(map,COL_STATUS_PUSERTIF.toLowerCase());
      var vals=sheet.getRange(2,1,lr-1,sheet.getLastColumn()).getValues();
      var total=0,perlu=0,verif=0,selesai=0;
      vals.forEach(function(row){
        if(!(iNama>=0&&row[iNama])) return; total++;
        var st=(iPus>=0?String(row[iPus]||""):"").toLowerCase();
        if(st.indexOf("selesai")>-1)selesai++;
        else if(st.indexOf("verif")>-1)verif++;
        else if(st.indexOf("perlu")>-1)perlu++;
      });
      result[sn]={total:total,perlu:perlu,verif:verif,selesai:selesai};
    });
    return {success:true,data:result};
  } catch(e){return {success:false,error:e.message,data:{}};}
}

/*──────────── HISTORY ────────────*/
function writeHistoryCC(sheetName, namaInstalasi, noGtt, penyulang, updates) {
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
    var hist=ss.getSheetByName(SHEET_HISTORY);
    if(!hist){_ensureHistorySheet();hist=ss.getSheetByName(SHEET_HISTORY);}
    var ts=nowWIB();
    updates.forEach(function(u){
      hist.appendRow([ts,sheetName,namaInstalasi,noGtt,penyulang,u.col,u.old||"-",u.val||"-"]);
    });
    var lr=hist.getLastRow();
    updates.forEach(function(u,i){
      var st=(u.val||"").toLowerCase();
      var bg=st.indexOf("selesai")>-1?"#dcfce7":st.indexOf("perlu")>-1?"#fee2e2":st.indexOf("verif")>-1?"#fef9c3":"#ffffff";
      hist.getRange(lr-updates.length+1+i,1,1,8).setBackground(bg);
    });
  } catch(e){Logger.log("writeHistoryCC error: "+e);}
}

// History dengan user info — disimpan terpisah untuk getHistoryCC
// Key: sheetName + namaInstalasi
// Format baris HISTORY: Timestamp|Sheet|Nama|NoGTT|Penyulang|Kolom|Sebelum|Sesudah
// Kolom User diambil dari data spreadsheet saat getHistoryCC dipanggil
function getHistoryCC(sheetName, namaInstalasi) {
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
    var hist=ss.getSheetByName(SHEET_HISTORY);
    if(!hist) return [];
    var vals=hist.getDataRange().getValues(), result=[];
    for(var i=1;i<vals.length;i++){
      if(String(vals[i][1])===sheetName && String(vals[i][2])===namaInstalasi){
        result.push({
          timestamp: String(vals[i][0]),
          kolom:     String(vals[i][5]),
          sebelum:   String(vals[i][6]),
          sesudah:   String(vals[i][7])
        });
      }
    }

    // Ambil user email yang pernah menyentuh row ini dari sheet asli
    // (kolom User di spreadsheet mencatat email terakhir yang mengisi via AppSheet)
    var sheet=ss.getSheetByName(sheetName);
    var userEmail="";
    if(sheet){
      var map=buildColMap(sheet);
      var iNama=g_(map,HDR.NAMA_INSTALASI), iUser=g_(map,HDR.USER);
      if(iNama>=0 && iUser>=0){
        var vals2=sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),sheet.getLastColumn()).getValues();
        vals2.some(function(row){
          if(String(row[iNama])===namaInstalasi){ userEmail=String(row[iUser]||""); return true; }
        });
      }
    }

    return {items:result.reverse(), userEmail:userEmail};
  } catch(e){Logger.log("getHistoryCC error: "+e); return {items:[], userEmail:""};}
}

/*──────────── REMINDER LAMA ────────────*/
function staleReminder(){
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID), lines="";
    ["GTT","SUTRSUTM"].forEach(function(sn){
      var sheet=ss.getSheetByName(sn); if(!sheet) return;
      var map=buildColMap(sheet);
      var iTs=g_(map,HDR.TIMESTAMP),iNama=g_(map,HDR.NAMA_INSTALASI),iPus=g_(map,COL_STATUS_PUSERTIF.toLowerCase());
      var vals=sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),sheet.getLastColumn()).getValues();
      vals.forEach(function(row){
        var nama=iNama>=0?String(row[iNama]||""):""; if(!nama) return;
        var st=(iPus>=0?String(row[iPus]||""):"").toLowerCase();
        if(st.indexOf("selesai")>-1) return;
        var ts=iTs>=0?row[iTs]:""; if(!ts) return;
        var d=ts instanceof Date?ts:new Date(ts); if(isNaN(d)) return;
        var days=Math.floor((new Date()-d)/(1000*60*60*24));
        if(days>=REMINDER_DAYS) lines+="\n⏰ *"+sn+"* | "+nama+" ("+days+" hari belum selesai)\n";
      });
    });
    if(lines) sendMessage(WA_PUSERTIF,"⚠️ *MOPHI — REMINDER PENDING LAMA*\n━━━━━━━━━━━━━━━━━━"+lines+"\n📅 "+nowWIB());
  } catch(e){Logger.log("staleReminder error: "+e);}
}

/*──────────── FONNTE ────────────*/
function sendMessage(target, text) {
  try {
    var res=UrlFetchApp.fetch("https://api.fonnte.com/send",{
      method:"post",
      headers:{"Authorization":FONNTE_TOKEN},
      contentType:"application/json",
      payload:JSON.stringify({target:target,message:text,countryCode:"62"}),
      muteHttpExceptions:true
    });
    var r=JSON.parse(res.getContentText());
    if(!r.status) Logger.log("Fonnte error ke "+target+": "+JSON.stringify(r));
  } catch(e){Logger.log("sendMessage error: "+e);}
}

/*──────────── MENU SPREADSHEET ────────────*/
function onOpen(){
  SpreadsheetApp.getUi().createMenu("📊 MOPHI Tools")
    .addItem("Kirim Laporan Status ke WA", "sendStatusReport")
    .addItem("Kirim Reminder Pending Lama","staleReminder")
    .addItem("Setup Kolom (jalankan sekali)","setupAll")
    .addToUi();
}

function sendStatusReport(){
  var ss=SpreadsheetApp.openById(SPREADSHEET_ID), lines="";
  ["GTT","SUTRSUTM"].forEach(function(sn){
    var sheet=ss.getSheetByName(sn); if(!sheet) return;
    var map=buildColMap(sheet);
    var iNama=g_(map,HDR.NAMA_INSTALASI),iPus=g_(map,COL_STATUS_PUSERTIF.toLowerCase());
    var vals=sheet.getRange(2,1,Math.max(1,sheet.getLastRow()-1),sheet.getLastColumn()).getValues();
    var total=0,perlu=0,verif=0,selesai=0;
    vals.forEach(function(row){
      if(!(iNama>=0&&row[iNama])) return; total++;
      var st=(iPus>=0?String(row[iPus]||""):"").toLowerCase();
      if(st.indexOf("selesai")>-1)selesai++;
      else if(st.indexOf("verif")>-1)verif++;
      else if(st.indexOf("perlu")>-1)perlu++;
    });
    lines+="\n*"+sn+"* — Total: "+total+" | 🔴 Perlu: "+perlu+" | 🟡 Verif: "+verif+" | 🟢 Selesai: "+selesai+" ("+Math.round(selesai/(total||1)*100)+"%)\n";
  });
  sendMessage(WA_PUSERTIF,"📊 *MOPHI — LAPORAN STATUS*\n━━━━━━━━━━━━━━━━━━\n"+lines+"\n📅 "+nowWIB());
}

/*──────────── SETUP ────────────*/
function setupAll(){
  var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
  ["GTT","SUTRSUTM"].forEach(function(sn){
    var sheet=ss.getSheetByName(sn);
    if(!sheet){Logger.log("Sheet "+sn+" tidak ditemukan!");return;}
    var map=buildColMap(sheet);
    var lc=sheet.getLastColumn();
    [COL_STATUS_UP3,COL_STATUS_PUSERTIF,COL_LINK_DRIVE].forEach(function(cn){
      if(g_(map,cn.toLowerCase())<0){
        lc++;
        sheet.getRange(1,lc).setValue(cn).setFontWeight("bold").setBackground("#0b4f8a").setFontColor("white");
        map[cn.toLowerCase()]=lc-1;
        Logger.log("Kolom '"+cn+"' ditambahkan ke "+sn+" kolom "+lc);
      } else { Logger.log("Kolom '"+cn+"' sudah ada di "+sn); }
    });
    var iUp3=g_(map,COL_STATUS_UP3.toLowerCase());
    var iPus=g_(map,COL_STATUS_PUSERTIF.toLowerCase());
    var lr=sheet.getLastRow();
    if(lr>1){
      sheet.clearConditionalFormatRules();
      var rules=[];
      [iUp3+1,iPus+1].forEach(function(col){
        if(col<1) return;
        var rng=sheet.getRange(2,col,lr-1,1);
        rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("Perlu Perbaikan").setBackground("#fee2e2").setFontColor("#dc2626").setBold(true).setRanges([rng]).build());
        rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("Menunggu Verifikasi").setBackground("#fef9c3").setFontColor("#92400e").setBold(true).setRanges([rng]).build());
        rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("Selesai").setBackground("#dcfce7").setFontColor("#166534").setBold(true).setRanges([rng]).build());
      });
      sheet.setConditionalFormatRules(rules);
    }
  });
  _ensureHistorySheet();
  Logger.log("✅ setupAll selesai!");
}

function _ensureHistorySheet(){
  var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
  var hist=ss.getSheetByName(SHEET_HISTORY);
  if(hist){Logger.log("HISTORY sudah ada.");return;}
  hist=ss.insertSheet(SHEET_HISTORY);
  hist.getRange(1,1,1,8).setValues([["Timestamp","Sheet","Nama Instalasi","No GTT","Penyulang","Kolom","Sebelum","Sesudah"]]).setFontWeight("bold").setBackground("#0b4f8a").setFontColor("white");
  hist.setFrozenRows(1); hist.autoResizeColumns(1,8);
  Logger.log("Sheet HISTORY dibuat.");
}

/*──────────── TEST ────────────*/
function authorizeAndTest(){
  try {
    var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
    Logger.log("✅ "+ss.getName());
    Logger.log("📋 Sheet: "+ss.getSheets().map(function(s){return s.getName();}).join(", "));
    var cc=getCommandCenterData(); Logger.log("📊 CC: "+cc.data.length+" rows");
    var g=getGttData(1); Logger.log("🔌 GTT pg1: "+g.data.length+"/"+g.total+" ("+g.totalPages+" hal)");
    var su=getSutrsutmData(1); Logger.log("⚡ SUTRSUTM pg1: "+su.data.length+"/"+su.total+" ("+su.totalPages+" hal)");
  } catch(e){Logger.log("❌ "+e.message);}
}
function testKirimWA(){ sendMessage(WA_PUSERTIF,"✅ *TEST KONEKSI FONNTE*\n━━━━━━━━━━━━━━━━━━\nMOPHI — Monitoring Pending Hasil Inspeksi\nPerwakilan PLN Jawa Timur\n📅 "+nowWIB()); }
function debugSheets(){
  var ss=SpreadsheetApp.openById(SPREADSHEET_ID);
  ss.getSheets().forEach(function(s){Logger.log("["+s.getName()+"] rows:"+s.getLastRow()+" cols:"+s.getLastColumn());});
  ["GTT","SUTRSUTM"].forEach(function(sn){
    Logger.log("\n=== HEADER "+sn+" ===");
    var sh=ss.getSheetByName(sn); if(!sh){Logger.log("TIDAK DITEMUKAN");return;}
    sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].forEach(function(h,i){if(h)Logger.log("Kol "+(i+1)+": ["+h+"]");});
  });
}
