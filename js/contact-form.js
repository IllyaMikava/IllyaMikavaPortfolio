(function(){var f=document.getElementById('ctForm');if(!f)return;
f.addEventListener('submit',function(e){e.preventDefault();var d=new FormData(f);location.href='mailto:IllyaMikava@gmail.com?subject='+encodeURIComponent('Hello Illya, from '+d.get('name'))+'&body='+encodeURIComponent(d.get('message')+'\n\n'+d.get('name')+' <'+d.get('email')+'>');});})();
