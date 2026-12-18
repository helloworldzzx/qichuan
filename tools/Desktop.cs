using System;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Linq;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

[assembly: AssemblyTitle("栖川志")]
[assembly: AssemblyProduct("栖川志")]
class Desktop {
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    static bool testing;
    static string root;
    static void Fail(Exception e) {
        if(testing) File.WriteAllText(Path.Combine(root,"error.log"), e.ToString());
        else MessageBox.Show("启动失败，请检查 Microsoft Edge WebView2 运行时及硬件加速。\n"+e.Message,"栖川志");
        Environment.Exit(1);
    }
    static byte[] Resource(string name) {
        using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var data=new MemoryStream()){
            input.CopyTo(data);
            return data.ToArray();
        }
    }
    static string Unpack(string folder,string name) {
        var path=Path.Combine(folder,name);
        var bytes=Resource(name);
        if(!File.Exists(path)||!File.ReadAllBytes(path).SequenceEqual(bytes)){
            var staged=path+"."+Guid.NewGuid().ToString("N")+".tmp";
            try {
                File.WriteAllBytes(staged,bytes);
                if(File.Exists(path))File.Replace(staged,path,null);
                else File.Move(staged,path);
            } finally {
                if(File.Exists(staged))File.Delete(staged);
            }
        }
        return path;
    }
    [STAThread]
    static void Main(string[] args) {
        testing=args.Length==1&&args[0]=="--verify";
        root=testing?Path.GetFullPath(@"qa\desktop-test"):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Qichuan");
        try {
            Directory.CreateDirectory(root);
            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
            Application.ThreadException+=(sender,e)=>Fail(e.Exception);
            bool first;
            using(var active=new System.Threading.Mutex(true,testing?@"Local\Qichuan.Verify":@"Local\Qichuan.Desktop",out first)){
                if(!first){
                    if(testing)throw new IOException("已有自检进程。");
                    MessageBox.Show("《栖川志》已经启动，请切回原窗口。","栖川志");
                    return;
                }
                // Do not resolve dependencies by extracting over a loaded DLL.
                // Old editions used the profile parent as a shared DLL folder.
                // Managed assemblies now stay in memory. Only the native loader
                // needs a file, scoped to the exact bytes of its SDK build.
                const string loader="WebView2Loader.dll";
                string runtime;
                using(var sha=System.Security.Cryptography.SHA256.Create()){
                    var id=BitConverter.ToString(sha.ComputeHash(Resource(loader))).Replace("-","").Substring(0,20);
                    runtime=Path.Combine(root,"runtime",id);
                }
                Directory.CreateDirectory(runtime);
                Unpack(runtime,loader);
                var core=Assembly.Load(Resource("Microsoft.Web.WebView2.Core.dll"));
                var forms=Assembly.Load(Resource("Microsoft.Web.WebView2.WinForms.dll"));
                AppDomain.CurrentDomain.AssemblyResolve+=(sender,e)=>{
                    if(e.Name==core.FullName)return core;
                    if(e.Name==forms.FullName)return forms;
                    return null;
                };
                SetProcessDPIAware();
                Application.EnableVisualStyles();
                StartGame(Unpack(root,"index.html"),runtime);
            }
        }catch(Exception e){Fail(e);}
    }
    static string Script(){
        using(var payload=Assembly.GetExecutingAssembly().GetManifestResourceStream("game.gz"))
        using(var zip=new GZipStream(payload,CompressionMode.Decompress))
        using(var reader=new StreamReader(zip,System.Text.Encoding.UTF8))
            return reader.ReadToEnd();
    }
    static void StartGame(string path,string runtime){
        CoreWebView2Environment.SetLoaderDllFolderPath(runtime);
        var window=new Form {Text="栖川志  "+Application.ProductVersion,Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath),ClientSize=new Size(1280,800),MinimumSize=new Size(800,540),StartPosition=FormStartPosition.CenterScreen};
        if(testing){window.Opacity=0;window.ShowInTaskbar=false;}
        else window.WindowState=FormWindowState.Maximized;
        var web=new WebView2{Dock=DockStyle.Fill};
        window.Controls.Add(web);
        window.Shown+=async (s,e)=>{
            try {
                var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"profile"));
                await web.EnsureCoreWebView2Async(env);
                var local=new Uri(path);
                web.AllowExternalDrop=false;
                web.CoreWebView2.NavigationStarting+=(sender,nav)=>{
                    if(nav.Uri!=local.AbsoluteUri)nav.Cancel=true;
                };
                web.CoreWebView2.NewWindowRequested+=(sender,win)=>{win.Handled=true;};
                web.CoreWebView2.NavigationCompleted+=async (sender,nav)=>{
                    if(window.IsDisposed||web.Source!=local||nav.WebErrorStatus==CoreWebView2WebErrorStatus.OperationCanceled)return;
                    try {
                        if(!nav.IsSuccess)throw new IOException("本地启动页加载失败。");
                        var result=await web.ExecuteScriptAsync(Script()+"\n;true");
                        if(result!="true")throw new IOException("无法初始化游戏。");
                    }catch(Exception ex){if(!window.IsDisposed)Fail(ex);}
                };
                web.CoreWebView2.Settings.AreDefaultContextMenusEnabled=false;
                web.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled=false;
                web.CoreWebView2.Settings.IsZoomControlEnabled=false;
                web.CoreWebView2.Settings.AreDevToolsEnabled=false;
                // WebView2 can be disposed before pagehide when the user clicks X.
                // Wait for the current run's write, also on Alt+F4.
                bool closing=false,writing=false;
                window.FormClosing+=async (sender,evt)=>{
                    if(closing||evt.CloseReason!=CloseReason.UserClosing)return;
                    evt.Cancel=true;
                    if(writing)return;
                    writing=true;
                    bool saved=false;
                    try {
                        var save=web.ExecuteScriptAsync("window.dispatchEvent(new Event('qichuan-close',{cancelable:true}))");
                        var timeout=System.Threading.Tasks.Task.Delay(5000);
                        saved=await System.Threading.Tasks.Task.WhenAny(save,timeout)==save&&await save=="true";
                    }catch(Exception){ }
                    writing=false;
                    if(!saved){
                        if(testing){Fail(new Exception("Save before close failed"));return;}
                        if(MessageBox.Show(window,"未能确认本局已保存。仍要退出吗？选择“否”可返回游戏，导出存档。",
                            "栖川志",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
                    }
                    closing=true;
                    window.BeginInvoke(new Action(window.Close));
                };
                bool full=false;
                Rectangle prior=window.Bounds;
                FormWindowState state=window.WindowState;
                web.CoreWebView2.WebMessageReceived+=(sender,msg)=>{
                    if(msg.Source!=local.AbsoluteUri)return;
                    string command=msg.TryGetWebMessageAsString();
                    if(command=="quit"){window.Close();return;}
                    if(command!="fullscreen")return;
                    if(!full){
                        var screen=Screen.FromControl(window).Bounds;
                        state=window.WindowState;
                        prior=window.RestoreBounds;
                        window.WindowState=FormWindowState.Normal;
                        window.FormBorderStyle=FormBorderStyle.None;
                        window.Bounds=screen;
                    }else{
                        window.FormBorderStyle=FormBorderStyle.Sizable;
                        window.Bounds=prior;
                        window.WindowState=state;
                    }
                    full=!full;
                };
                web.Source=local;
                if(testing){
                    for(int i=0;i<100;i++){
                        await System.Threading.Tasks.Task.Delay(300);
                        var result=await web.ExecuteScriptAsync("!!document.querySelector('#shelf .slot')&&!document.getElementById('loading')");
                        if(result=="true"){
                            // Exercise the release bundle in qa/desktop-test, isolated from the player's profile.
                            if(File.Exists(Path.Combine(root,"verify-resume"))){
                                result=await web.ExecuteScriptAsync(@"(()=>{
                                    const row=Array.from(document.querySelectorAll('#modal .slotrow')).find(el=>el.textContent.includes('3 村共'))
                                    if(!row)return 'missing three-village slot'
                                    row.querySelector('[data-act^=""load ""]').click()
                                    document.querySelector('#mapbar .maptitle').click()
                                    document.querySelector('#modal [data-act=""open atlas""]').click()
                                    if(![9,10].every(id=>document.querySelector('.map-name[data-act=""travel '+id+'""]')))return 'missing destination'
                                    document.querySelector('#modal .map-x').click()
                                    document.querySelector('#settings-tools [data-act=""open saves""]').click()
                                    return !!document.querySelector('#modal .slotrow.current')
                                })()");
                                if(result!="true")throw new Exception("Could not resume the three-village test save: "+result);
                            }
                            result=await web.ExecuteScriptAsync(@"(()=>{
                                const click=a=>document.querySelector('[data-act=""'+a+'""]').click()
                                click('open new')
                                click('form rule 2')
                                click('start')
                                click('confirm')
                                document.querySelector('#camera-tools [data-act=""walk""]').click()
                                return document.body.classList.contains('walk-on') &&
                                    !!document.querySelector('#photo .chosen[data-act=""cameraMode 2""]')
                            })()");
                            if(result!="true")throw new Exception("Third-person walk failed");
                            await System.Threading.Tasks.Task.Delay(350);
                            result=await web.ExecuteScriptAsync(@"(()=>{
                                document.querySelector('#photo [data-act=""cameraMode 1""]').click()
                                return !!document.querySelector('#photo .chosen[data-act=""cameraMode 1""]')
                            })()");
                            if(result!="true")throw new Exception("First-person walk failed");
                            await System.Threading.Tasks.Task.Delay(350);
                            result=await web.ExecuteScriptAsync(@"(()=>{
                                document.querySelector('#photo [data-act=""walk""]').click()
                                return !document.body.classList.contains('walk-on') && document.querySelector('#camera-tools').offsetWidth>0
                            })()");
                            if(result!="true")throw new Exception("Return to map failed");
                            result=await web.ExecuteScriptAsync("document.querySelector('#clock .date').click();document.querySelectorAll('#modal canvas[data-term]').length===24");
                            if(result!="true")throw new Exception("Calendar failed");
                            result=await web.ExecuteScriptAsync("document.querySelector('#modal .modal-x').click();document.querySelector('#mapbar .maptitle').click();document.querySelector('#modal [data-act=\"open atlas\"]').click();document.querySelectorAll('.map-hit').length===11&&document.querySelector('.map-silk image').getAttribute('href').startsWith('data:image/png')");
                            if(result!="true")throw new Exception("Atlas failed");
                            result=await web.ExecuteScriptAsync(@"(()=>{
                                const click=a=>document.querySelector('[data-act=""'+a+'""]').click()
                                for(const [id,area] of [[9,'海边'],[10,'沙漠']]){
                                    click('buy '+id)
                                    if(!document.querySelector('#modal').textContent.includes('免费解锁并前往')||document.querySelector('[data-pay]'))return false
                                    click('confirm')
                                    if(!document.querySelector('#side').textContent.includes(area+' · 择址立村'))return false
                                    click('open atlas')
                                }
                                if(!document.querySelector('.map-name[data-act=""travel 9""]'))return false
                                click('travel 0')
                                return !document.querySelector('#side').textContent.includes('择址立村')
                            })()");
                            if(result!="true")throw new Exception("Expansion travel failed");
                            result=await web.ExecuteScriptAsync(@"(()=>{
                                const click=a=>document.querySelector('[data-act=""'+a+'""]').click()
                                click('open saves')
                                const initial=document.querySelectorAll('#modal .slotrow').length
                                const current=document.querySelector('#modal .slotrow.current')
                                if(!current || !current.textContent.includes('3 村共'))return false
                                click('open new');click('start');click('confirm');click('open saves')
                                if(document.querySelectorAll('#modal .slotrow').length!==initial+1)return false
                                document.querySelector('#modal .slotrow.current [data-act^=""delete ""]').click()
                                click('confirm')
                                if(document.querySelectorAll('#modal .slotrow').length!==initial ||
                                    document.querySelector('#modal .slotrow.current'))return false
                                document.querySelector('#modal .slotrow [data-act^=""load ""]').click()
                                return !document.querySelector('#modal .slotrow')
                            })()");
                            if(result!="true")throw new Exception("Independent saves and deletion failed");
                            await web.ExecuteScriptAsync("window.chrome.webview.postMessage('fullscreen')");
                            await System.Threading.Tasks.Task.Delay(400);
                            if(!full||window.FormBorderStyle!=FormBorderStyle.None||window.Bounds!=Screen.FromControl(window).Bounds)throw new Exception("Fullscreen failed");
                            await web.ExecuteScriptAsync("window.chrome.webview.postMessage('fullscreen')");
                            await System.Threading.Tasks.Task.Delay(400);
                            if(full)throw new Exception("Restore failed");
                            window.Close();return;
                        }
                    }
                    throw new Exception(await web.ExecuteScriptAsync("document.body.innerText.slice(0,250)"));
                }
            }catch(Exception ex){Fail(ex);}
        };
        Application.Run(window);
    }
}
