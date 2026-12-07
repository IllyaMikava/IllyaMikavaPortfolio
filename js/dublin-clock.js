(function(){var e=document.getElementById('dubTime');if(!e)return;
var f=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Dublin',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
function t(){e.textContent=f.format(new Date())}t();setInterval(t,1000)})();
