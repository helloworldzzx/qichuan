// Shared ink and mineral washes, in 480 x 300 design units.
export function brush(c,i){
  let n=i*7919+12345
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  c.lineCap=c.lineJoin='round'
  function paint(p,fill,stroke,width=1){
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  function poly(points,fill,stroke,width){
    const p=new Path2D()
    for(const [x,y] of points)p.lineTo(x,y)
    p.closePath()
    paint(p,fill,stroke,width)
  }
  function path(d,fill,stroke,width){paint(new Path2D(d),fill,stroke,width)}
  function line(points,stroke,width=1){
    const p=new Path2D()
    for(const [x,y] of points)p.lineTo(x,y)
    paint(p,null,stroke,width)
  }
  function ellipse(x,y,rx,ry,fill,angle=0,stroke,width){
    const p=new Path2D()
    p.ellipse(x,y,rx,ry,angle,0,2*Math.PI)
    paint(p,fill,stroke,width)
  }
  function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
  function gradient(y1,y2,...colors){
    const g=c.createLinearGradient(0,y1,0,y2)
    colors.forEach((col,k)=>g.addColorStop(k/(colors.length-1),col))
    return g
  }
  return {poly,path,line,ellipse,rect,gradient,rand}
}
