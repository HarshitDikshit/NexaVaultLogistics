function userData(){
    let name:string ="Guest";
     const handleClick=()=>{
        console.log("old",name);
        name="Sonam";
        console.log("new",name);
     }
    return(
        <>
           <h2>Hello {name}</h2>
           <button onClick={handleClick} >Change Name</button>
        </>
    )

}

export default userData;