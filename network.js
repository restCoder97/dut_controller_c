// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.0.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/9.19.1/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/9.0.0/firebase-firestore.js"
import { collection, getDoc, addDoc, Timestamp,doc} from "https://www.gstatic.com/firebasejs/9.0.0/firebase-firestore.js"
import { query, orderBy, limit, where, onSnapshot,setDoc } from "https://www.gstatic.com/firebasejs/9.0.0/firebase-firestore.js"
import { databaseSelection,flagReset,recall_page } from "./main.js";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// The Firebase web config is not kept in the repository (see README.md). It comes from
// firebase-config.js: on GitHub Pages the deploy workflow writes that file from repository
// secrets; for local testing, copy firebase-config.example.js. It is loaded only when
// connecting, so the rest of the page works without it.
async function loadFirebaseConfig(){
  try {
    const { firebaseConfig } = await import("./firebase-config.js");
    return firebaseConfig;
  } catch (err) {
    throw new Error("Could not load firebase-config.js. Copy firebase-config.example.js to firebase-config.js and fill in the Firebase config (see README.md).", { cause: err });
  }
}

var app = NaN;
var db = NaN;

var selected_chamber = "";
var lastCommand = {};
var aSocket =  new WebSocket(`ws://127.0.0.1:9669`);
aSocket.onmessage = function(event){
  if (event.data == "Websocket Good"){
    var btconnect = document.querySelector('.connect-form button');
    btconnect.click()
  }
}

export async function qurey(chamber,information){    
    const docRef = doc(db,chamber,information);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        console.log("Document data:", docSnap.data());
      } else {
        console.log("No such document!");
      }
}

export async function completeEmitting(data = NaN,bt_raw = ""){
    await setDoc(doc(db,selected_chamber,"emitted"),lastCommand);
    await setDoc(doc(db,selected_chamber,"status"),{"status":"Sent:","Json":data});
    //await setDoc(doc(db,selected_chamber,"status"),{"status":"Sent:","Json":data});
    /*if(bt_raw!=""){
      await setDoc(doc(db,selected_chamber,"status"),{"status":"Sent:","Json":data,"bt_raw":bt_raw});
    }else{
      await setDoc(doc(db,selected_chamber,"status"),{"status":"Sent:","Json":data});
    }*/
    console.log("Notified Server!");
}

// The DUT controller refused the command or could not carry it out. Recorded where a success
// is, so the test software sees the failure instead of waiting; "emitted" is left alone, so the
// command is not taken as applied.
export async function failEmitting(data, error){
    if (selected_chamber === "" || !db){
      return;   // not listening: nothing to record
    }
    await setDoc(doc(db,selected_chamber,"status"),{"status":"Fail","Json":data,"error":error});
}


export async function connect(chamber,remoteMode = false){
    selected_chamber = chamber;
    app = initializeApp(await loadFirebaseConfig());
    db = getFirestore(app);
    await setDoc(doc(db,selected_chamber,"emitted"),{"Connected":"Success"});
    await setDoc(doc(db,selected_chamber,"status"),{"status":"Sent:"});
    const unsub = onSnapshot(
      doc(db, chamber, "command"), 
      { includeMetadataChanges: true }, 
      (doc) => {
          lastCommand = doc.data();
          databaseSelection(doc.data());
    });
    const onInformation = onSnapshot(
      doc(db, chamber, "information"), 
      { includeMetadataChanges: true }, 
      (doc) => {
          var lastInformation = doc.data();
          if (lastInformation['status'] !== null && lastInformation['status'] == 'Restart'){
            //flagReset()
            //databaseSelection(lastCommand);
            console.log("OK");
          }
    });

}

export async function update_status(status){
  if(selected_chamber!==""){
    await setDoc(doc(db,selected_chamber,"information"),{"status":status});
  }
}

