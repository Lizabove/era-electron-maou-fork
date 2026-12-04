/**
 * @typedef EraConfig
 * @property [system]
 * @property {boolean} system.[_replace]
 * @property {boolean} system.[collapseBlankLines]
 * @property {boolean} system.[disableClear]
 * @property {string[]} system.[extendedCharaTables]
 * @property {boolean} system.[hideUserInput]
 * @property {boolean} system.[saveCompressedData]
 * @property {number} system.[saveFiles]
 * @property {string} system.[static]
 * @property {string} system.[mode]
 * @property [window]
 * @property {boolean} window.[autoMax]
 * @property {string} window.[fontFamily]
 * @property {number} window.[fontSize]
 * @property {number} window.[height]
 * @property {number} window.[width]
 * @property {number} window.[audio]
 * @property {number} window.[orientation]
 * @property {number} window.[limit]
 */
/**
 * @typedef EraGameBase
 * @property {string} author
 * @property {string} info
 * @property {string} year
 * @property {string} title
 * @property {number} gameCode
 * @property {number} defaultChara
 * @property {number} version
 * @property {string} versionName
 * @property {number} allowVersion
 * @property {string} site
 * @property {string} icon
 * @property {string} versionCheck
 * @property {string} baseZip
 */
/**
 * @typedef EraData
 * @property {Record<string,Record<string,*>>} abl
 * @property {Record<string,Record<string,*>>} base
 * @property {Record<string,Record<string,*>>} maxbase
 * @property {Record<string,Record<string,string|string[]>>} callname
 * @property {Record<string,Record<string,number>>} relation
 * @property {Record<string,number>} love
 * @property {Record<string,Record<string,*>>} cflag
 * @property {Record<string,Record<string,*>>} cstr
 * @property {Record<string,Record<string,*>>} equip
 * @property {Record<string,Record<string,*>>} [ex]
 * @property {Record<string,Record<string,*>>} [nowex]
 * @property {Record<string,Record<string,*>>} exp
 * @property {Record<string,*>} flag
 * @property item
 * @property {number} item.bought
 * @property {Record<string,number>} item.hold
 * @property {Record<string,number>} item.price
 * @property {Record<string,number>} item.sales
 * @property {Record<string,Record<string,*>>} mark
 * @property {Record<string,Record<string,*>>} [delta]
 * @property {Record<string,Record<string,*>>} [deltabase]
 * @property {Record<string,Record<string,*>>} [palam]
 * @property {Record<string,Record<string,*>>} juel
 * @property {Record<string,Record<string,*>>} [gotjuel]
 * @property {Record<string,Record<string,*>>} [source]
 * @property {Record<string,Record<string,*>>} [stain]
 * @property {Record<string,Record<string,*>>} talent
 * @property {Record<string,Record<string,*>>} [tcvar]
 * @property {Record<string,Record<string,*>>} [tequip]
 * @property {Record<string,*>} [tflag]
 * @property {number} version
 * @property {number} code
 * @property {number[]} no
 */
/**
 * @typedef EraGlobal
 * @property {Record<string,string>} saves
 * @property {number} version
 * @property {number} [code]
 */
/**
 * @typedef EraStatic
 * @property {{id:number,name:string,calname:string}} chara
 * @property [item]
 * @property {Record<string,number>} item.name
 * @property {Record<string,number>} item.price
 * @property {Record<string,number>} juel
 * @property relationship
 * @property {Record<string,string>} relationship.callname
 * @property {Record<string,number>} relationship.relation
 * @property {Record<string,number>} flag
 * @property {Record<string,number>} global
 * @property _replace
 * @property {string} _replace.briefInformationOnLoading
 * @property {string} _replace.briefInformationAfterLoading
 * @property {string} _replace.briefInformationOnResources
 * @property {EraGameBase} gamebase
 * @property [abl]
 * @property [base]
 * @property [cflag]
 * @property [cstr]
 * @property [equip]
 * @property [ex]
 * @property [exp]
 * @property [flag]
 * @property [global]
 * @property [mark]
 * @property [stain]
 * @property [talent]
 * @property [tcvar]
 * @property [tequip]
 * @property [tflag]
 * @property [source]
 */
