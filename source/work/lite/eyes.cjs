// This rig uses flat pill-shaped eyes. Render the original contours analytically
// at display resolution so separate eyelash/iris masks cannot leave pinholes.
exports.outline=src=>src.replace('c = eyeBall(uFace - 2, p);',`
      if (abs(uRect.z-64.0)<0.1 && abs(uRect.w-129.0)<0.1) {
        vec2 gaze = uEyeState[uFace-2].zw;
        vec2 q = p-uRect.xy-vec2(31.8,64.6)-clamp(gaze,vec2(-2.5,-2.),vec2(2.5,2.));
        vec2 axis = normalize(vec2(0.098,1.0));
        float sd = length(q-axis*clamp(dot(q,axis),-35.7,35.7))-24.3;
        float w = max(0.35,0.63*fwidth(sd));
        c = vec4(0.126,0.118,0.126,1.)*(1.-smoothstep(-w,w,sd));
      } else c = eyeBall(uFace-2,p);`)
exports.layers=src=>src.replace('const mesh = buildGrid(rects[n], part',`
      const pill = rects['eye'+i+'_ball'][2]===64 && rects['eye'+i+'_ball'][3]===129 && rig.image.width===1254;
      if (pill && part!=='ball') continue;
      const mesh = buildGrid(rects[n], part`).replace('rig.mesh.eyeCell, alphaOf(imgs[n])','rig.mesh.eyeCell, pill ? new Uint8Array(64*129).fill(255) : alphaOf(imgs[n])')
