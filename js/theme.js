/* 主题早置 + 切换：localStorage('gz-theme') > 默认暗色（维护者 2027-01-02 裁决：暗色为主，亮色靠按钮切换）。
   经典同步脚本，须在 style.css 之前加载以防 FOUC。 */
(function(){var root=document.documentElement;
try{var t=localStorage.getItem('gz-theme');if(t==='light'||t==='dark'){root.dataset.theme=t}}catch(e){}
document.addEventListener('DOMContentLoaded',function(){document.addEventListener('click',function(e){
var btn=e.target&&e.target.closest?e.target.closest('#theme-toggle'):null;if(!btn)return;
root.dataset.theme=root.dataset.theme==='light'?'dark':'light';try{localStorage.setItem('gz-theme',root.dataset.theme)}catch(e){}});});
})();
