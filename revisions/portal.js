'use strict';
(()=>{
 try{sessionStorage.removeItem('revisionSession')}catch{}
 const workspace='https://revisions-mdcitkkqpa-uc.a.run.app/revisions/';
 const invite=/^#activate=[A-Za-z0-9_-]{43}$/.test(location.hash)?location.hash:'';
 if(location.hash)history.replaceState(null,'',location.pathname);
 if(window.top===window)document.querySelector('iframe').contentWindow.location.replace(workspace+invite);
})();
