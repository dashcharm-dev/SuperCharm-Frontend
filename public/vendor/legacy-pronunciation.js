(function (global) {
var console = {
  assert: function () {},
  log: global.console && global.console.log ? global.console.log.bind(global.console) : function () {},
  warn: global.console && global.console.warn ? global.console.warn.bind(global.console) : function () {},
  error: global.console && global.console.error ? global.console.error.bind(global.console) : function () {},
};
function F(value) { return value; }
function L(value) { return value; }
function A(value) { return value; }

// ---- _262.js ----
﻿class _870
{
	static _871(_1136,_1149)
	{
		if(!_1136.getAttribute("enable"))
		{
			_1136.setAttribute("enable","true");
			_1136._1151 = _1136.onclick;
			_1136._1733 = _1136.onmousedown;
			_1136._1734 = _1136.style.cursor;
		}
		var _1735,text;
		_1735 = _1136.getElementsByTagName("img")[0];
		if (!_1735)
			_1735 = _1136;
		text=_1136.getElementsByTagName("span")[0];
		if(_1149)
		{
			_1136.setAttribute("enable", "true");
			if(_1735)
				_1735.style.webkitFilter = "";
			if(text)
				text.style.color="";
			_1136.style.cursor = _1136._1734;
			_1136.onclick = _1136._1151;
			_1136.onmousedown = _1136._1733;
		}
		else
		{
			_1136.setAttribute("enable", "false");
			if(_1735)
				_1735.style.webkitFilter = "grayscale(100%)";
			if (text)
				text.style.color="gray";
			_1136.style.cursor="";
			_1136.onclick = null;
			_1136.onmousedown = null;
		}
	}

	static _1736=new Array();
	static _1737(_1738)
	{
		var _1739=document.createElement("script");
		_1739.onload=function()
		{
			let _1736;
			_1736=_870._1736;
			if(_1736[0]._1137)
				_1736[0]._1137();
			_1736.shift();
			if(_1736.length)
				_870._1737(_1736[0]);
		}
		_1739.setAttribute('type','text/javascript');
		_1739.setAttribute('src',_1738._1740);
		document.getElementsByTagName('head')[0].appendChild(_1739);
	}
	static _970(_1740,_1137)
	{
		let _1741=new Object();
		_1741._1740=_1740;
		_1741._1137=_1137;
		this._1736.push(_1741);
		if(this._1736.length==1)
			this._1737(_1741);
	}
	static _1742(_909=-1)
	{
		function _1743()
		{
			document.removeEventListener("mouseup",_1743,true);
			document.onselectstart = null;
			document.body.style.cursor = "";
			if (_909 != -1)
			{
				if (_1744 != _1745._1746.bind(_874[_909])(A("_9673")))
					_911._912(_909);
			}
			_870._1747();
		};
		document.addEventListener("mouseup", _1743, true);
		document.onselectstart=function()
		{
			return false;
		}
		let cursor;
		cursor = event.target.style.cursor;
		document.body.style.cursor = cursor;
		let _1744;
		if (_909 != -1)
			_1744 = _1745._1746.bind(_874[_909])(A("_9673"));
		_870._1748();
	}
	static _1747()
	{
		if (this._1749())
			parent._1750();
		else
			_920._1747();
	}
	static _1748()
	{
		if (this._1749())
			parent._1751();
		else
			_920._1748();
	}



	static _1752(_1227)
	{
		
		
		return /^[a-zA-Z\'\.\,\s\-]+$/.test(_1227);
	}
	static _1753 (_1754)
	{
		if (_1754 <= 0.5)
			return _1754 * 2;
		return 1 + (10 - 1) * (_1754 - 0.5) / (1 - 0.5);
	};

	static _1755(_1756)
	{
		if(_1756<=1)
			return _1756/2;
		return 0.5+0.5*(_1756-1)/(10-1);
	}
	static _1753(_1754)
	{
		if(_1754<=0.5)
			return _1754*2;
		return 1+(10-1)*(_1754-0.5)/(1-0.5);
	}
	static _1757(_1758)
	{
		if(_1758<=50)
			return _1758/50;
		return 1+(10-1)*(_1758-50)/50;
	}
	static _1759(_1756)
	{
		if(_1756<=1)
			return _1756*50;
		
		return 50+50*(_1756-1)/(10-1);
	}
	static _1760(_1758)
	{
		if(_1758<=50)
			return 0.1+(1-0.1)*_1758/50;
		return 1+(10-1)*(_1758-50)/50;
	}
	static _1761(_1762)
	{
		if(_1762<=1)
			return 50*(_1762-0.1)/(1-0.1);
		return 50+50*(_1762-1)/(10-1);
	}
	static _1058(_827, y1, _988, x1, x)
	{
		if (x1 == _988)
			return (_827 + y1) / 2;
		return _827 + (y1 - _827) * (x - _988) / (x1 - _988);
	}

	static _1763(x, y, _1764)
	{
		let _1765;
		let _1766;
		_1766 = x * x + y * y;
		_1766 = Math.sqrt(_1766);
		if (_1766 == 0)
			_1765 = 0;
		else
		{
			_1765 = Math._1767(x / _1766);
			if (y < 0)
				_1765 = Math.PI * 2 - _1765;
		}
		if (_1764)
			_1764(_1766);
		return _1765;
	}



	static _1768(result, _1103)
	{
		if (_1103 == null)
			return null;
		if (Array.isArray(result) != Array.isArray(_1103))
			console.assert(0);
		if (Array.isArray(result))
			result.length = 0;
		for (let key in _1103)
		{
			if (_1103.hasOwnProperty(key))
			{
				let _1769;
				_1769 = _1103[key];
				if (typeof _1769 != 'function')
				{
					if (typeof _1769 == 'object')
						result[key] = _870._1770(_1769);
					else
						result[key] = _1769;
				}
			}
		}
	}
	static _1771(result,_1103)
	{
		if (_1103 == null)
			return null;
		if (Array.isArray(result) != Array.isArray(_1103))
			console.assert(0);
		if (Array.isArray(result))
			result.length = 0;
		for (let key in result)
			if (typeof result[key] != "function")
				delete result[key];
		for (let key in _1103)
		{
			if (_1103.hasOwnProperty(key))
			{
				let _1769;
				_1769 = _1103[key];
				if (typeof _1769 != 'function')
				{
					if (typeof _1769 == 'object')
						result[key] = _870._1770(_1769);
					else
						result[key] = _1769;
				}
			}
		}
    }
	static _1770(_1103)
	{
		if (_1103 == null)
			return null;
		let _1772;
		_1772 = Array.isArray(_1103);
		let result;
		if (_1772)
			result = new Array();
		else
			result = new Object();
		this._1771(result, _1103);
		return result;
	}

	static _1773(_1103)
	{
		if(_1103==null)
			return null;
		let _1772;
		_1772 = Array.isArray(_1103);
		let result;
		if (_1772)
			result = new Array();
		else
			result = new Object();
		for(let key in _1103)
		{
			if(_1103.hasOwnProperty(key))
			{
				let _1769;
				_1769 = _1103[key];
				if (typeof _1769 == 'object')
					result[key] = _870._1773(_1769); 
				else if (typeof _1769 == 'function')
					result[key] = _870._1774(_1769,result);
				else
					result[key] = _1769;
			}
		}

		if (!_1772)
		{
			let _1775;
			_1775 = _1103.constructor;
			if (_1775)
			{
				var propertyNames = Object.getOwnPropertyNames(_1775.prototype);
				for (let _1051 = 0; _1051 < propertyNames.length; _1051++)
				{
					let _1665 = propertyNames[_1051];
					if (_1665 == "constructor" || _1665 == "__defineGetter__" || _1665 == "__defineSetter__" || _1665 == "hasOwnProperty" || _1665 == "__lookupGetter__" || _1665 == "__lookupSetter__" || _1665 == "isPrototypeOf" || _1665 == "propertyIsEnumerable" || _1665 == "toString" || _1665 == "valueOf" || _1665 == "__proto__" || _1665 == "toLocaleString")
						continue;
					let _1776 = _1775.prototype[_1665];
					if (typeof _1776 == "function")
						result[_1665] = _870._1774(_1776, result);
					else
						result[_1665] = _1776;
				}
			}
		}
		return result;
	}
	static _1777(_1703)
	{
		var _857;
		_857 = _1703;
		_857 = _857.replace(/\\/g, "\\\\");
		_857 = _857.replace(new RegExp("\"", "gm"), "\\\"");
		_857 = _857.replace(new RegExp("\'", "gm"), "\\\'");
		return _857;
	}
	static _1778(_1703)
	{
		var _857;
		_857 = _1703;
		_857 = _857.replace(new RegExp("&", "gm"), "&amp;");
		_857 = _857.replace(new RegExp("<", "gm"), "&lt;");
		_857 = _857.replace(new RegExp(">", "gm"), "&gt;");
		return _857;
	}
	static _1749()
	{
		if (self.frameElement && self.frameElement.tagName == "IFRAME")
			return true;
		return false;
	}
	static _1774(_1779,_1154)
	{
		if (_1779._1780)
			_1779 = _1779._1780;
		let _857;
		_857 = _1779.bind(_1154);
		_857._1780 = _1779;
		return _857;
	}
	static _1781(_1782,_1783)
	{
		if (_1782 == -1)
			return -1;
		if (_1782 == _1783)
			return -1;
		if (_1783 < _1782)
			return _1782 - 1;
		return _1782;
    }
	static _1784(_1782, _1785)
	{
		if (_1782 == -1)
			return -1;
		if (_1782 >= _1785)
			_1782++;
		return _1782;
	}
	
	
	
	
	
	static _1786(_1787)
	{
		return _1787.toString().match(/\/\*\s([\s\S]*)\s\*\//)[1];
	}
	static _1788(_1703, _1789)
	{
		return _1703.substr(_1703.length - _1789);
	}
	static _1654(_1703,_1789)
	{
		return _1703.substr(0,_1789);
	}
	static _1684(_1703,_1790)
	{
		if (_1703.length >= _1790.length)
			if (_870._1654(_1703,_1790.length) == _1790)
				return true;
		return false;
	}
	static _1653(_1703, _1791)
	{
		if (_1703.length >= _1791.length)
			if (_870._1788(_1703,_1791.length) == _1791)
				return true;
		return false;
	}
	static _1792(_1703, _1793, substring)
	{
		let _857;
		let _1794, _1795;
		if (_1793 < 0)
			_1793 = 0;
		if (_1793 < _1703.length)
			_1794 = _870._1654(_1703, _1793);
		else
			_1794 = _1703;
		if (_1793 + substring.length < _1703.length)
			_1795 = _1703.substr(_1793 + substring.length);
		else
			_1795 = "";
		_857 = _1794 + substring +_1795;
		return _857;
	}
	static _1796()
	{
		switch (navigator.language.toLowerCase())
		{
			case "zh-cn":
			case "zh-sg":
			case "zh-tw":
				return "chinese";
			case "ja":
			case "ja-jp":
				return "japanese";
			case "zh-hk":
			case "yue":
			case "zh-yue":
			case "zh-yue-hk":
			case "yue-hk":
				return "cantonese";
			
			default:
				return "english";
		}
	}
	static _1797(_1798,_1480,_1799)
	{
		if (_1798 < 0)
			_1798 = 0;
		if (_1798 > 1)
			_1798 = 1;
		let _1800;
		function _1801()
		{
			
			
			
			
			
			if (_1798 < 4 / 6.)
				_1798 = this._1058(0., 4 / 6., 4 / 6., 0., _1798);
			else
				_1798 = this._1058(4 / 6., 1., 1., 4 / 6., _1798);
			_1800 = Math.floor(_1798 * (255 * 6 - 1));
		}
		if ((!_1799) && _1480)
			_1800 = Math.floor(_1798 * (255 * 6 - 1));
		else if ((!_1799) && (!_1480))
			_1800 = Math.floor(_1798 * 255 * 5);
		else if (_1799 && _1480)
			_1801.bind(this)();
		else
		{
			_1798 *= (5 / 6.);
			_1801.bind(this)();
		}
			
		let _1802, _1803, _1804;
		let value;
		if (_1800 < 255)
		{
			value=_1800;
			_1802 = 255;
			_1803 =value ;
			_1804 = 0;
		}
		else if (_1800 < 255 * 2)
		{
			value=_1800-255;
			_1802 = 255 -value ;
			_1803 = 255;
			_1804 = 0;
		}
		else if (_1800 < 255 * 3)
		{
			value=_1800-255 * 2;
			_1802 = 0;
			_1803 = 255;
			_1804 =value ;
		}
		else if (_1800 < 255 * 4)
		{
			value=_1800-255 * 3;
			_1802 = 0;
			_1803 = 255 -value ;
			_1804 = 255;
		}
		else if (_1800 < 255 * 5)
		{
			value=_1800-255 * 4;
			_1802 =value ;
			_1803 = 0;
			_1804 = 255;
		}
		else if (_1800 < 255 * 6)
		{
			value=_1800-255 * 5;
			_1802 = 255;
			_1803 = 0;
			_1804 = 255 -value ;
		}
		return [_1802, _1803, _1804];
	}
	static _1805(_1806,_1807)
	{
		let _1808 = _1806[0].length;
		let _1809, _1810, _1811, _1812;
		for (let _1813 = 1; _1813 < _1808; _1813++)
		{
			let _1814;
			_1814 = _1813 - 1;
			let _1815, _1816;
			_1815 = _1814 / (_1808 - 1);
			_1816 = _1813 / (_1808 - 1);
			if (!(_1815 <= _1807 && _1807 <= _1816))
				continue;
			let _1817, _1818, _1819, _1820;
			let _1821, _1822, _1823, _1824;
			_1817 = _1806[0][_1814];
			_1818 = _1806[1][_1814];
			_1819 = _1806[2][_1814];
			_1820 = _1806[3][_1814];
			_1821 = _1806[0][_1813];
			_1822 = _1806[1][_1813];
			_1823 = _1806[2][_1813];
			_1824 = _1806[3][_1813];
			_1809 = _870._1058(_1817, _1821, _1815, _1816, _1807);
			_1810 = _870._1058(_1818, _1822, _1815, _1816, _1807);
			_1811 = _870._1058(_1819, _1823, _1815, _1816, _1807);
			_1812 = _870._1058(_1820, _1824, _1815, _1816, _1807);
			break;
		}
		return [_1809, _1810, _1811, _1812];
	}


	static _1825(_1826, _1827)
	{
		function _1828(_1829)
		{
			return _1829 > 64 && _1829 < 91
				? _1829 - 65
				: _1829 > 96 && _1829 < 123
					? _1829 - 71
					: _1829 > 47 && _1829 < 58
						? _1829 + 4
						: _1829 === 43
							? 62
							: _1829 === 47
								? 63
								: 0;
		}

		const _1830 = _1826.replace(/[^A-Za-z0-9+/]/g, ""); 
		const _1831 = _1830.length;
		const _1832 = _1827
			? Math.ceil(((_1831 * 3 + 1) >> 2) / _1827) * _1827
			: (_1831 * 3 + 1) >> 2;
		const _1833 = new Uint8Array(_1832);

		let _1834;
		let _1835;
		let _1836 = 0;
		let _1837 = 0;
		for (let _1838 = 0; _1838 < _1831; _1838++)
		{
			_1835 = _1838 & 3;
			_1836 |= _1828(_1830.charCodeAt(_1838)) << (6 * (3 - _1835));
			if (_1835 === 3 || _1831 - _1838 === 1)
			{
				_1834 = 0;
				while (_1834 < 3 && _1837 < _1832)
				{
					_1833[_1837] = (_1836 >>> ((16 >>> _1834) & 24)) & 255;
					_1834++;
					_1837++;
				}
				_1836 = 0;
			}
		}

		return _1833;
	}
	static _1704(_1826, _1827)
	{
		return this._1825(_1826, _1827).buffer;
	}


	
	static _1839(_1840)
	{
		function _1841(_1842)
		{
			return _1842 < 26
				? _1842 + 65
				: _1842 < 52
					? _1842 + 71
					: _1842 < 62
						? _1842 - 4
						: _1842 === 62
							? 43
							: _1842 === 63
								? 47
								: 65;
		}

		let _1834 = 2;
		let _1830 = "";

		const _1843 = _1840.length;
		let _1836 = 0;
		for (let _1844 = 0; _1844 < _1843; _1844++)
		{
			_1834 = _1844 % 3;
			
			
			
			

			_1836 |= _1840[_1844] << ((16 >>> _1834) & 24);
			if (_1834 === 2 || _1840.length - _1844 === 1)
			{
				_1830 += String.fromCodePoint(
					_1841((_1836 >>> 18) & 63),
					_1841((_1836 >>> 12) & 63),
					_1841((_1836 >>> 6) & 63),
					_1841(_1836 & 63),
				);
				_1836 = 0;
			}
		}
		return (
			_1830.substring(0, _1830.length - 2 + _1834) +
			(_1834 === 2 ? "" : _1834 === 1 ? "=" : "==")
		);
	}
	static _1694(_1840)
	{
		return this._1839(new Uint8Array(_1840));
	}

	static _1397(_1845)
	{
		let _1329 = _1845.getBoundingClientRect();
		if (event.clientX >= _1329.left && event.clientX <= _1329.right && event.clientY >= _1329.top && event.clientY <= _1329.bottom)
			return true;
		return false;
	}

	static _1846(_1847, _1848)
	{
		let _1849;
		_1849 = _1847 % _1848;
		if (_1849 < 0)
			_1849 += _1848;
		return _1849;
	}

	static _1341(x)
	{
		while (true)
		{
			if (!x)
				return true;
			if (x.style.display == "none")
				return false;
			x = x.parentElement;
		}
	}

	static _1850(_1851, _1152, _1852, _1853, _1854, _1855)
	{
		let _381 = document.createElement('input');
		_381.type = 'text';
		document.body.appendChild(_381);
		_381.style.position = "absolute";
		_381.style.left = _1853 + 'px';
		_381.style.top = _1854 + 'px';
		if (!_1851())
			_381.value = L(_1855);
		else
			_381.value = _1851();
		_381.oninput = function ()
		{
			let value;
			value = _381.value;
			if (value == L(_1855))
				value = "";
			_1152(value);
			if (_1852)
				_1852();
		}
		_381.onfocus = function ()
		{
			if (this.value == L(_1855))
				this.select();
		}
		function _1856()
		{
			event.stopPropagation();
			document.body.removeChild(_381);
			document.removeEventListener('click', _1857, true);
			document.removeEventListener("keyup", _1858, true);
			_381 = null;
		}

		function _1858()
		{
			if (event.key === 'Enter')
				_1856();
		}
		document.addEventListener("keyup", _1858, true);

		_381.focus();
		function _1857()
		{
			if (event.target !== _381)
				_1856()
		}
		document.addEventListener('click', _1857, true);
	}
	static _1859(_1670, _1860)
	{
		let _1861, _1862;
		_1861 = Math.floor(_1860);
		_1862 = _1861 + 1;
		let left, right;
		left = _1670[Math.max(Math.min(_1861, _1670.length - 1), 0)];
		right = _1670[Math.max(Math.min(_1862, _1670.length - 1), 0)];
		let _1863;
		_1863 = _1860 - _1861;
		let _1864;
		_1864 = 1 - _1863;
		return left * _1864 + right * _1863;
	}
	static _1865(_1866, _1867)
	{
		let _1868;
		_1868 = _1866.length;
		let _1869;
		_1869 = Math.round(_1868 * _1195._1870 / _1867);
		let _1871;
		if (Math.abs(_1869 - 1) < 1e-9)
			_1871 = 1;
		else
			_1871 = (_1868 - 1) / (_1869 - 1);
		let _1872;
		_1872 = new Float32Array(_1869);
		for (let _1873 = 0; _1873 < _1869; _1873++)
		{
			let _1874;
			_1874 = _1873 * _1871;
			_1872[_1873] = _870._1859(_1866, _1874);
		}
		return _1872;
	}

	static _1875(_1876, _1877)
	{
		let _1878 = 1;
		let _1879 = 16;
		let _1880 = true
		let _1881;
		_1881 = new DataView(_1876.buffer);
		function _929(data, _1112, _1882)
		{
			for (var _1111 = 0; _1111 < _1882.length; _1111++)
			{
				data.setUint8(_1112 + _1111, _1882.charCodeAt(_1111))
			}
		}
		let _1883 = _1879
		let buffer = new ArrayBuffer(44 + _1881.byteLength)
		let data = new DataView(buffer)
		let _1884 = _1878
		let _1112 = 0
		
		_929(data, _1112, 'RIFF')
		_1112 += 4
		
		data.setUint32(_1112, 36 + _1881.byteLength, true)
		_1112 += 4
		
		_929(data, _1112, 'WAVE')
		_1112 += 4
		
		_929(data, _1112, 'fmt ')
		_1112 += 4
		
		data.setUint32(_1112, 16, true)
		_1112 += 4
		
		data.setUint16(_1112, 1, true)
		_1112 += 2
		
		data.setUint16(_1112, _1884, true)
		_1112 += 2
		
		data.setUint32(_1112, _1877, true)
		_1112 += 4
		
		data.setUint32(_1112, _1884 * _1877 * (_1883 / 8), true)
		_1112 += 4
		
		data.setUint16(_1112, _1884 * (_1883 / 8), true)
		_1112 += 2
		
		data.setUint16(_1112, _1883, true)
		_1112 += 2
		
		_929(data, _1112, 'data')
		_1112 += 4
		
		data.setUint32(_1112, _1881.byteLength, true)
		_1112 += 4

		
		for (let _1111 = 0; _1111 < _1881.byteLength;)
		{
			data.setUint8(_1112, _1881.getUint8(_1111), true)
			_1112++
			_1111++
		}

		return data
	}


	static _1885(_1886, _1887, _1888, _1889)
	{
		return _1886 <= _1889 && _1887 >= _1888;
	}
	static _1890(_1891, _1892, _1893, _1894)
	{
		let start, _1791;
		start = Math.max(_1891, _1893);
		_1791 = Math.min(_1892, _1894);
		if (start <= _1791)
			return [start, _1791];
		return null;
	}
	static _1895(_1703)
	{
		if (_1703 && _1703.charAt(0) === '\uFEFF')
		{
			_1703 = _1703.slice(1);
			if (_1703 && _1703.charAt(0) === '\uFEFF')
				_1703 = _1703.slice(1);
		}
		return _1703;
	}
	static _1109(_931)
	{
		if (!_931)
			return "";
		const _1110 = new Uint8Array(_931);
		let result = '';
		for (let _1111 = 0; _1111 < _1110.length; _1111 += 16) 
		{
			const _1112 = _1111.toString(16).padStart(8, '0');
			const slice = _1110.slice(_1111, _1111 + 16);
			const _1113 = Array.from(slice)
				.map(_834 => _834.toString(16).padStart(2, '0'))
				.join(' ');
			const padding = '   '.repeat(16 - slice.length);
			const _1114 = Array.from(slice)
				.map(_834 => (_834 >= 32 && _834 <= 126) ? String.fromCharCode(_834) : '.')
				.join('');
			result += _1112 + '  ' + _1113 + padding + '  ' + _1114 + '\n';
		}
		return result.trim();
	}
}
function _1896(_1136,_1149)
{
	_870._871(_1136,_1149);
}




function CMisc_GetLongString(_1787)
{
	return _1787.toString().match(/\/\*\s([\s\S]*)\s\*\//)[1];
}
function _1750()
{
	_870._1747();
}
function _1751()
{
	_870._1748();
}

class _1897
{
	_1898=5;
	_1899(_1898)
	{
		this._1898=_1898;
	}
	_1000()
	{
		this._1898=(this._1898*9301+49297)%233280;
		return this._1898/233280.0;
	}
}



function _1900(_1901)
{
	return "({get value(){return " + _1901 + ";}, set value(v){" + _1901 + "=v;}})";
}
function _1068(_1902, value)
{
	_1902.value = value;
}



// ---- _360/_362.js ----
﻿class _3583
{
	_2291 = "a";
	_2292 = "";
	_3584 = 0;
	_3585 = 0.1358;
	_2293 = "";
	_2294 = "a";
	_2295 = "";
	_3586 = 0;
	_3587 = 1000;

	
	_3588 = 0.3;
	_3589 = -0.1;
	_3590 = -0.3;
	_3591 = 0.1;

	
	
	
	
	
	_3592;
	_3593;
	_3594;

	_3595 = false;
	_3596 = false;
	
	
	
	
	_3597 = 0;

	
	_2288 = false;
	_3598 = -1;

	_3599 = 0;

	_3600;
	_3601;
	_3602;
	_3603;

	
	
	
	
	
	_3604 = new _3605();
	

	_3606 = false;
	_3607 = false;

	_2759(_362)
	{
		for (let key in this)
			if (this[key] !== this._3604)
				this[key] = _362[key];
		this._3604._2759(_362._3604);
	}
	_3608(_362, _2286)
	{
		
		if (_2286)
			if (_362._3598 == -1)
				return;
		
		this._3587 = _362._3587;
		this._3588 = _362._3588;
		this._3589 = _362._3589;
		this._3590 = _362._3590;
		this._3591 = _362._3591;
		this._3597 = _362._3597;
		this._3598 = _362._3598;
		if (
			this._3609() == _362._3609() &&
			this._3610() == _362._3610() &&
			this._3611() == _362._3611() &&
			this._3612() == _362._3612()
		)
			this._3604._2759(_362._3604);
	}

	_3613()
	{
		return this._3604._3614 == 1;
	}

	_3615()
	{
		return _2167._3616(this._3592);
	}

	_3617()
	{
		if (this._3618())
			return true;
		if (this._3592 == "普通声带音" || this._3592 == "_9755" || this._3592 == "浊辅音过度到元音" || this._3592 == "_6374" || this._3592 == "英语bglr过度音" || this._3592 == "浊辅音" || this._3592 == "清辅音后的浊辅音" || this._3592 == "爆破声带音" || this._3592 == "英语bglr爆破音" || this._3592 == "送气破擦音后部" || this._3592 == "不送气破擦音后部")
			return false;
		return true;
    }

	_3618()
	{
		if (this._3592 == "过度声带音" || this._3592 == "过度到浊辅音前声带音" || this._3592 == "_9756")
			if (this._2288)
				return true;
		return false;
	}

	_3609()
	{
		if (this._3592 == "爆破清音" || this._3592 == "英语bglr清擦音" || this._3592 == "清摩擦音" || this._3592 == "破擦音" || this._3592 == "_9757" || this._3592 == "_9758")
			return true;
		if (this._3592 == "浊辅音" && _2167._3619(this._2291) && _2167._3620(this._2291))
			return true;
		return false;
	}
	_3610()
	{
		if (this._3592 == "浊辅音" && _2167._3619(this._2291) && (!_2167._3620(this._2291)))
			return true;
		if (this._3592 == "爆破声带音" && (_2167._3621(this._2291) || _2167._3622(this._2291) || _2167._3623(this._2291) ))
			return true;
		return false;
	}
	_3611()
	{
		if (this._3592 == "浊辅音前声带音")
			if (this._3613())
				return true;
		return false;
	}
	_3612()
	{
		if (this._3592 == "浊辅音前声带音")
			if (!this._3613())
				return true;
		return false;
	}
}
class _3624
{
	_3625 = new _3626();
	_3627 = new _3628();
	_2283 = new Array();
	_2284 = new Array();
	_2285 = new Array();
	_2287 = new _3583();
	constructor()
	{
		this._2287._3592 = "过度声带音";
		this._2287._2288 = false;
	}
	_2759(_2279)
	{
		function _3629(_3187, _3188)
		{
			_3187.length = _3188.length;
			for (let _1051 = 0; _1051 < _3187.length; _1051++)
			{
				let _1475 = new _3583();
				_3187[_1051] = _1475;
				let _1476;
				_1476 = _3188[_1051];
				_1475._2759(_1476);
			}
		}
		_3629(this._2283, _2279._2283);
		_3629(this._2284, _2279._2284);
		_3629(this._2285, _2279._2285);
		this._2287._2759(_2279._2287);
	}
	_3608(_2279)
	{
		function _3630(_3187, _3188)
		{
			let _3189;
			_3189 = Math.min(_3187.length, _3188.length);
			for (let _1051 = 0; _1051 < _3189; _1051++)
			{
				let _1475 = _3187[_1051];
				let _1476;
				_1476 = _3188[_1051];
				_1475._3608(_1476,false);
			}
		}
		_3630(this._2283, _2279._2283);
		_3630(this._2284, _2279._2284);
		_3630(this._2285, _2279._2285);
		this._2287._3608(_2279._2287,true);
	}
	_3631()
	{
		let _1670 = [...this._2283, ...this._2284, ...this._2285];
		if (_1670.length == 0)
			return null;
		return _1670[0];
	}
	_3632()
	{
		let _1670 = [...this._2283, ...this._2284, ...this._2285];
		if (_1670.length == 0)
			return null;
		return _1670[_1670.length - 1];
    }
	_3633()
	{
		if (this._2287._2288)
			return this._2287;
		return this._3632();
	}
}



// ---- _360/_363.js ----
﻿class _3634
{
	static _3635(_362)
	{
		_362._3588 = 0.3;
		_362._3589 = -0.1;
		_362._3590 = -0.3;
		_362._3591 = 0.1; 
    }
	static _3636(_362)
	{
		_362._3588 = 0.3;
		_362._3589 = -0.3;
		_362._3590 = -0.3;
		_362._3591 = 0.3;
	}
	static _3637(_362)
	{
		_362._3588 = 0.3;
		_362._3589 = -0.3;
		_362._3590 = -0.3;
		_362._3591 = 0.0;
	}
	static _3638(_362)
	{
		_362._3588 = 0.3;
		_362._3589 = -0.3;
		_362._3590 = -0.3;
		_362._3591 = 0.0;
	}
	static _3639(_2282)
	{
		let _3640;
		_3640 = _2282[_2282.length - 1];

		
		
		
		
		if (_3640._2294 != 'ŋ' && _3640._2294 != _2167._3641)
			return;
		let _3642;
		_3642 = _3640._2291;
		if (!['i', 'ɨ', 'ɪ', 'y','e','ʊ', 'u'].includes(_3642))
			return;

		let _3643;
		_3643 = 0;
		for (let _1051 = _2282.length - 2; _1051 >= 0; _1051--)
		{
			let _362;
			_362 = _2282[_1051];
			if ((!_2167._3644(_362._2291)) || (!_2167._3644(_362._2294)))
				break;
			_3643 += _362._3587;
		}
		_3640._3587 += _3643 * 2;

		_3640._3588 = 0.4475264008356864;
		_3640._3589 = 0;
		_3640._3590 = -0.9;
		_3640._3591 = 0;
	}
	static _3645(_3646, _3647, _3648)
	{
		
		
		
		if (_3646 == 'a' || _3646 == 'ä' || _3646 == 'ɑ' || _3646 == 'ɐ' || _3646 == 'æ' || _3646 == 'ʌ' || _3646 == 'ɔ')
		{
			_3647._3588 = 0.7086696562032885;
			_3647._3589 = 0;
			_3647._3590 = -0.5334266402993251;
			_3647._3591 = 0.9090909090909091;

			_3648._3588 = 0.486374695863747;
			_3648._3589 = -0.19786096256684493;
			_3648._3590 = -0.4255474452554745;
			_3648._3591 = 0.5133689839572193;
			_3648._3587 *= 0.65;
		}
		else if (_3646 == 'ɤ' || _3646 == 'o' || _3646 == 'ɵ' || _3646 == _2167._3649)
		{
			_3647._3588 = 0.30324700564321083;
			_3647._3589 = -0.22994652406417113;
			_3647._3590 = -0.3041424077836823;
			_3647._3591 = 0.3315508021390374;

			_3648._3588 = 0.46403351434200985;
			_3648._3589 = -0.3743315508021391;
			_3648._3590 = -0.3161321671525754;
			_3648._3591 = 0.3155080213903743;
		}
		else
		{
			_3647._3588 = 0.7732142857142856;
			_3647._3589 = 0;
			_3647._3590 = -0.7714285714285715;
			_3647._3591 = 0;

			_3648._3588 = 0.6339285714285714;
			_3648._3589 = 0;
			_3648._3590 = -0.7732142857142856;
			_3648._3591 = 0;
		}
	}
	
	
	
	
	
	
	
	
	
	static _3650(_2282, _416)
	{
		let _3651;
		let _3652;
		_3651 = _2282[_2282.length - 1];
		if (_2282.length >= 2)
			_3652 = _2282[_2282.length - 2];
		function _3653()
		{
			_3651._3588 = 0.8;
			_3651._3589 = 0;
			_3651._3590 = -0.22;
			_3651._3591 = 0.23;
		}
		function _3654()
		{
			_3651._3588 = 0.22;
			_3651._3589 = -0.23;
			_3651._3590 = -0.8;
			_3651._3591 = 0;
		}
		function _3655()
		{
			_3652._3588 = 0.22;
			_3652._3589 = -0.23;
			_3652._3590 = -0.8;
			_3652._3591 = 0;

			_3651._3588 = 0.8;
			_3651._3589 = 0;
			_3651._3590 = -0.22;
			_3651._3591 = 0.23;
		}
		switch (_416._3656)
		{
			case _3543._3657: _3653(); break;
			case _3543._3658: _3654(); break;
			case _3543._3659: _3653(); break;
			case _3543._3660: _3654(); break;
			case _3543._3661: _3653(); break;
			case _3543._3662: _3655(); break;
			case _3543._3663: console.assert(0); break;
			case _3543._3664: _3653(); break;
		}
	}
	
	
	
	
	static _3665(_362)
	{
		_362._3588 = 0.13216783216783215;
		_362._3589 = -0.19523809523809524;
		_362._3590 = -0.9;
		_362._3591 = 0;
	}
}



// ---- _360/_388.js ----
﻿class _2167
{
	_1665 = "a";
	_3859 = "普通声带音";

	
	
	
	
	
	
	

	
	
	
	
	
	

	
	static _2171 = "鹅";
	static _3860 = "釰";
	static _3861 = "皑";
	static _3649 = "嗷";
	
	static _3862 = "桲";
	static _3863 = "棏";
	static _3864 = "戨";
	


	static _3819 = "礎";
	static _3865 = "駐";
	static _3866 = "馳";
	static _3867 = "銍";
	static _3868 = "氜";
	static _3869 = "囸";
	static _3870 = "潍";

	static _3820 = "縟";
	static _3871 = "馹";
	static _3872 = "侞";
	static _3873 = "洳";
	static _3874 = "杁";
	static _3875 = "铷";
	static _3876 = "肅";
	static _3877 = "竪";
	static _3878 = "謖";
	static _3879 = "獳";
	static _3880 = "術";
	static _3881 = "嗕";
	static _3882 = "濡";
	static _3883 = "筎";
	static _3884 = "蓐";

	
	
	
	
	
	
	
	

	static _3703 = "袪";
	static _3704 = "崌";
	static _3705 = "岠";
	static _3706 = "槒";
	static _3707 = "稸";

	static _3821 = "鏷";
	static _3822 = "鵜";
	static _3823 = "錁";
	static _3824 = "嬨";
	static _3825 = "啓";
	static _3702 = "䓫";
	static _3818 = "黜";
	static _3885 = "嗤";

	
	
	
	
	
	
	
	


	
	static _3886 = "鉺";static _3887 = "諤";static _3888 = "簃";static _3889 = "鹉";static _3890 = "锿";static _3891 = "錒";static _3892 = "霭";static _3893 = "蜗";static _3894 = "骛";static _3895 = "硙";static _3896 = "彧";static _3897 = "楰";static _3898 = "懊";static _3899 = "僾";static _3900 = "锕";static _3901 = "遨";static _3902 = "噁";static _3903 = "屿";static _3904 = "阿";
	static _3905 = "骊"; static _3906 = "誺"; static _3907 = "铼"; static _3908 = "琜"; static _3909 = "镴"; static _3910 = "焒"; static _3911 = "絽"; static _3912 = "_9768"; static _3913 = "梠"; static _3914 = "镥"; static _3915 = "嘞"; static _3916 = "鱲"; static _3917 = "儠"; static _3918 = "蕗"; static _3919 = "猡"; static _3920 = "粩"; static _3921 = "邋"; static _3922 = "耢"; static _3923 = "騋"; static _3924 = "擸"; static _3925 = "浰"; static _3926 = "浬"; static _3927 = "蛚"; static _3928 = "㭞"; static _3929 = "蔍"; static _3930 = "辢"; static _3912 = "鋝"; static _3931 = "椤";
	static _3932 = "缡"; static _3933 = "猍"; static _3934 = "箂"; static _3935 = "襰"; static _3936 = "菈"; static _3937 = "葎"; static _3938 = "榈"; static _3939 = "_9769"; static _3940 = "馿"; static _3941 = "鲈"; static _3942 = "泐"; static _3943 = "鞡"; static _3944 = "柆"; static _3945 = "鹭"; static _3946 = "摞"; static _3947 = "铑"; static _3948 = "蜡"; static _3949 = "栳"; static _3950 = "徕"; static _3951 = "翋"; static _3952 = "檑"; static _3953 = "䍣"; static _3954 = "裂"; static _3955 = "烮"; static _3956 = "彔"; static _3957 = "楋"; static _3939 = "㨼"; static _3958 = "羅";
	static _3959 = "蚭"; static _3960 = "錼"; static _3961 = "氖"; static _3962 = "艿"; static _3963 = "鎿"; static _3964 = "钕"; static _3965 = "釹"; static _3966 = "_9770"; static _3967 = "衄"; static _3968 = "孥"; static _3969 = "訥"; static _3970 = "納"; static _3971 = "镎"; static _3972 = "笯"; static _3973 = "锘"; static _3974 = "垴"; static _3975 = "衲"; static _3976 = "铙"; static _3977 = "耏"; static _3978 = "捺"; static _3979 = "䘦"; static _3980 = "䝚"; static _3981 = "氝"; static _3982 = "㐻"; static _3983 = "弩"; static _3984 = "嗱"; static _3966 = "疟"; static _3985 = "諾";
	
	static _3986 = "猊"; static _3987 = "釢"; static _3988 = "疓"; static _3989 = "肭"; static _3990 = "駑"; static _3991 = "抐"; static _3992 = "妠"; static _3993 = "豽"; static _3994 = "穤"; static _3995 = "蹃"; static _3996 = "砮"; 
	static _3997 = "埿"; static _3998 = "鯢"; static _3999 = "鲵"; static _4000 = "㘨"; static _4001 = "鮾"; static _4002 = "倷"; static _4003 = "㮈"; static _4004 = "靹";
	
	static _4005 = "詸"; static _4006 = "鿏"; static _4007 = "麥"; static _4008 = "邁"; static _4009 = "遤"; static _4010 = "牳"; static _4011 = "鉬"; static _4012 = "_9771"; static _4013 = "拇"; static _4014 = "胟"; static _4015 = "麼"; static _4016 = "罵"; static _4017 = "禡"; static _4018 = "砪"; static _4019 = "黙"; static _4020 = "錨"; static _4021 = "鷌"; static _4022 = "酕"; static _4023 = "霡"; static _4024 = "祃"; static _4025 = "謎"; static _4026 = "冞"; static _4027 = "嘧"; static _4028 = "糜"; static _4029 = "坶"; static _4030 = "傌"; static _4012 = "烕"; static _4031 = "鏌";
	
	static _4032 = "呣"; static _4033 = "輼"; static _3641 = "鶲";
	static _4034 = "踇"; static _4035 = "募"; static _4036 = "姆"; static _4037 = "幕"; static _4038 = "幙"; static _4039 = "慕"; static _4040 = "暮"; static _4041 = "_9772"; static _4042 = "炑"; static _4043 = "狇"; static _4044 = "畆"; static _4045 = "畒"; static _4046 = "畝"; static _4047 = "畞"; static _4048 = "睦"; static _4049 = "穆"; static _4050 = "苜"; static _4051 = "莯"; static _4052 = "蚞"; static _4053 = "鉧"; static _4054 = "钼"; static _4055 = "㾇"; static _4056 = "䊾"; static _4057 = "眸"; static _4058 = "謀"; static _4059 = "饃"; static _4060 = "饝"; static _4041 = "蘑"; static _4061 = "㷬"; static _4062 = "艒";
	
	
	
	
	static _4063 = "銦"; static _4064 = "煾"; static _4065 = "摁"; static _4066 = "纭"; static _4067 = "鹌"; 
	static _4068 = "蚓"; static _4069 = "蒽"; static _4070 = "嗯"; static _4071 = "雲"; static _4072 = "桉";
	static _4073 = "琵"; static _4074 = "鎃"; static _4075 = "俳"; static _4076 = "牌"; static _4077 = "琶"; static _4078 = "璞"; static _4079 = "埔"; static _4080 = "_9773"; static _4081 = "菩"; static _4082 = "镤"; static _4083 = "陂"; static _4084 = "妑"; static _4085 = "潖"; static _4086 = "菐"; static _4087 = "酦"; static _4088 = "咆"; static _4089 = "袙"; static _4090 = "狍"; static _4091 = "猅"; static _4092 = "帕"; static _4093 = "胚"; static _4094 = "呸"; static _4095 = "泼"; static _4096 = "箥"; static _4097 = "舗"; static _4098 = "皅"; static _4099 = "譜"; static _4080 = "瞥"; static _4100 = "嘙";
	static _4101 = "痞"; static _4102 = "蒎"; static _4103 = "徘"; static _4104 = "渒"; static _4105 = "耙"; static _4106 = "噗"; static _4107 = "蒲"; static _4108 = "_9774"; static _4109 = "潽"; static _4110 = "陠"; static _4111 = "岥"; static _4112 = "舥"; static _4113 = "筢"; static _4114 = "鋪"; static _4115 = "頗"; static _4116 = "庖"; static _4117 = "怕"; static _4118 = "袍"; static _4119 = "簲"; static _4120 = "葩"; static _4121 = "豾"; static _4122 = "岯"; static _4123 = "蔢"; static _4124 = "婆"; static _4125 = "墣"; static _4126 = "䯲"; static _4127 = "鐠"; static _4108 = "氕"; static _4128 = "魄";
	static _4129 = "铍"; static _4130 = "簰"; static _4131 = "棑"; static _4132 = "啪"; static _4133 = "爬"; static _4134 = "浦"; static _4135 = "扑"; static _4136 = "_9775"; static _4137 = "圃"; static _4138 = "痡"; static _4139 = "䥽"; static _4140 = "跁"; static _4141 = "钯"; static _4142 = "鯆"; static _4143 = "潑"; static _4144 = "萢"; static _4145 = "帊"; static _4146 = "軳"; static _4147 = "輫"; static _4148 = "趴"; static _4149 = "伾"; static _4150 = "坯"; static _4151 = "粕"; static _4152 = "珀"; static _4153 = "䈻"; static _4154 = "䶕"; static _4155 = "镨"; static _4136 = "鐅"; static _4156 = "㨇";
	static _4157 = "涕"; static _4158 = "苔"; static _4159 = "酞"; static _4160 = "钛"; static _4161 = "铊"; static _4162 = "秃"; static _4163 = "涋"; static _4164 = "_9776"; static _4165 = "痜"; static _4166 = "鵚"; static _4167 = "忑"; static _4168 = "塌"; static _4169 = "塔"; static _4170 = "凃"; static _4171 = "鸵"; static _4172 = "韬"; static _4173 = "祂"; static _4174 = "驮"; static _4175 = "忲"; static _4176 = "涾"; static _4177 = "㖒"; static _4178 = "蕛"; static _4179 = "萜"; static _4180 = "貼"; static _4181 = "汢"; static _4182 = "䵬"; static _4164 = "鐡"; static _4183 = "魠";
	static _4184 = "鹈"; static _4185 = "鈦"; static _4186 = "舦"; static _4187 = "肽"; static _4188 = "鉈"; static _4189 = "禿"; static _4190 = "湥"; static _4191 = "_9777"; static _4192 = "鋵"; static _4193 = "鼵"; static _4194 = "忒"; static _4195 = "踏"; static _4196 = "榻"; static _4197 = "徒"; static _4198 = "陀"; static _4199 = "萄"; static _4200 = "沓"; static _4201 = "沱"; static _4202 = "汰"; static _4203 = "崉"; static _4204 = "稊"; static _4205 = "挮"; static _4206 = "鉄"; static _4207 = "蹆"; static _4208 = "釷"; static _4209 = "蹋"; static _4191 = "鐵"; static _4210 = "駝";
	static _4211 = "剔"; static _4212 = "梯"; static _4213 = "囼"; static _4214 = "孡"; static _4215 = "溻"; static _4216 = "踢"; static _4217 = "荼"; static _4218 = "_9778"; static _4219 = "涂"; static _4220 = "悇"; static _4221 = "铽"; static _4222 = "榙"; static _4223 = "禢"; static _4224 = "菟"; static _4225 = "饦"; static _4226 = "騊"; static _4227 = "溚"; static _4228 = "仛"; static _4229 = "胎"; static _4230 = "褟"; static _4231 = "綈"; static _4232 = "绨"; static _4233 = "蓷"; static _4234 = "煺"; static _4235 = "钍"; static _4236 = "貪"; static _4218 = "餮"; static _4237 = "馲";
	static _4238 = "啃"; static _4239 = "開"; static _4240 = "鐦"; static _4241 = "忾"; static _4242 = "閊"; static _4243 = "枯"; static _4244 = "褲"; static _4245 = "_9779"; static _4246 = "库"; static _4247 = "苦"; static _4248 = "蝌"; static _4249 = "喀"; static _4250 = "鉲"; static _4251 = "窟"; static _4252 = "濶"; static _4253 = "烤"; static _4254 = "卡"; static _4255 = "闊"; static _4256 = "楷"; static _4257 = "桛"; static _4258 = "疴"; static _4259 = "鈳"; static _4260 = "钶"; static _4261 = "牁"; static _4262 = "䇢"; static _4263 = "咵"; static _4245 = "愙"; static _4264 = "鞟";
	static _4265 = "錹"; static _4266 = "锎"; static _4267 = "凯"; static _4268 = "锴"; static _4269 = "佧"; static _4270 = "哭"; static _4271 = "酷"; static _4272 = "_9780"; static _4273 = "絝"; static _4274 = "裤"; static _4275 = "柯"; static _4276 = "胩"; static _4277 = "垰"; static _4278 = "庫"; static _4279 = "葀"; static _4280 = "洘"; static _4281 = "咔"; static _4282 = "擴"; static _4283 = "铠"; static _4284 = "裃"; static _4285 = "愘"; static _4286 = "牱"; static _4287 = "苛"; static _4288 = "蚵"; static _4289 = "㱠"; static _4290 = "骻"; static _4272 = "渇"; static _4291 = "韕";
	static _4292 = "奒"; static _4293 = "揩"; static _4294 = "剀"; static _4295 = "闿"; static _4296 = "輆"; static _4297 = "恺"; static _4298 = "鮬"; static _4299 = "_9781"; static _4300 = "跍"; static _4301 = "堀"; static _4302 = "堁"; static _4303 = "凱"; static _4304 = "剴"; static _4305 = "狜"; static _4306 = "霩"; static _4307 = "銬"; static _4308 = "嘅"; static _4309 = "鞹"; static _4310 = "垲"; static _4311 = "慨"; static _4312 = "碦"; static _4313 = "揢"; static _4314 = "砢"; static _4315 = "氪"; static _4316 = "秙"; static _4317 = "胯"; static _4299 = "炣"; static _4318 = "㗥";
	static _4319 = "铋"; static _4320 = "鉳"; static _4321 = "贁"; static _4322 = "絔"; static _4323 = "仈"; static _4324 = "佈"; static _4325 = "埗"; static _4326 = "_9782"; static _4327 = "钚"; static _4328 = "捗"; static _4329 = "剥"; static _4330 = "玐"; static _4331 = "岜"; static _4332 = "荹"; static _4333 = "饽"; static _4334 = "煲"; static _4335 = "叭"; static _4336 = "玻"; static _4337 = "敗"; static _4338 = "朳"; static _4339 = "怭"; static _4340 = "萆"; static _4341 = "驳"; static _4342 = "駁"; static _4343 = "補"; static _4344 = "䃻"; static _4345 = "㾟"; static _4326 = "瘪"; static _4346 = "淿";
	static _4347 = "鉍"; static _4348 = "狈"; static _4349 = "掰"; static _4350 = "粨"; static _4351 = "釟"; static _4352 = "廍"; static _4353 = "钸"; static _4354 = "_9783"; static _4355 = "鳪"; static _4356 = "鈈"; static _4357 = "碆"; static _4358 = "蚆"; static _4359 = "粑"; static _4360 = "蔀"; static _4361 = "波"; static _4362 = "褒"; static _4363 = "羓"; static _4364 = "啵"; static _4365 = "拜"; static _4366 = "笆"; static _4367 = "柲"; static _4368 = "佖"; static _4369 = "渤"; static _4370 = "箔"; static _4371 = "悑"; static _4372 = "㶚"; static _4373 = "㻉"; static _4354 = "鱉"; static _4374 = "浡";
	static _4375 = "毙"; static _4376 = "邶"; static _4377 = "粺"; static _4378 = "栢"; static _4379 = "夿"; static _4380 = "卟"; static _4381 = "歨"; static _4382 = "_9784"; static _4383 = "咘"; static _4384 = "柨"; static _4385 = "鉢"; static _4386 = "芭"; static _4387 = "捌"; static _4388 = "踄"; static _4389 = "菠"; static _4390 = "藵"; static _4391 = "鲃"; static _4392 = "紴"; static _4393 = "捭"; static _4394 = "豝"; static _4395 = "妼"; static _4396 = "妣"; static _4397 = "脖"; static _4398 = "鑮"; static _4399 = "䝵"; static _4400 = "欛"; static _4401 = "㘵"; static _4382 = "鳖"; static _4402 = "萡";
	static _4403 = "嬶"; static _4404 = "鮅"; static _4405 = "猈"; static _4406 = "薭"; static _4407 = "鼥"; static _4408 = "鐴"; static _4409 = "庯"; static _4410 = "_9785"; static _4411 = "誧"; static _4412 = "餔"; static _4413 = "礡"; static _4414 = "詙"; static _4415 = "魃"; static _4416 = "轐"; static _4417 = "餑"; static _4418 = "儤"; static _4419 = "颰"; static _4420 = "撥"; static _4421 = "兡"; static _4422 = "跋"; static _4423 = "䎵"; static _4424 = "沘"; static _4425 = "鉑"; static _4426 = "钹"; static _4427 = "䋠"; static _4428 = "灞"; static _4429 = "抪"; static _4410 = "鼈"; static _4430 = "㶿";
	static _4431 = "陛"; static _4432 = "鄁"; static _4433 = "摆"; static _4434 = "稗"; static _4435 = "垻"; static _4436 = "篰"; static _4437 = "簿"; static _4438 = "_9786"; static _4439 = "峬"; static _4440 = "捕"; static _4441 = "拨"; static _4442 = "靶"; static _4443 = "鈀"; static _4444 = "逋"; static _4445 = "钵"; static _4446 = "鑤"; static _4447 = "弝"; static _4448 = "砵"; static _4449 = "拝"; static _4450 = "杷"; static _4451 = "荜"; static _4452 = "苾"; static _4453 = "挬"; static _4454 = "鈸"; static _4455 = "䊇"; static _4456 = "覇"; static _4438 = "龞"; static _4457 = "鋍";
	static _4458 = "蜚"; static _4459 = "肥"; static _4460 = "废"; static _4461 = "廃"; static _4462 = "墢"; static _4463 = "費"; static _4464 = "絥"; static _4465 = "_9787"; static _4466 = "服"; static _4467 = "馥"; static _4468 = "咈"; static _4469 = "發"; static _4470 = "伐"; static _4471 = "㚕"; static _4472 = "咐"; static _4473 = "垘"; static _4474 = "垡"; static _4475 = "姇"; static _4476 = "廢"; static _4477 = "姂"; static _4478 = "蜰"; static _4479 = "狒"; static _4480 = "符"; static _4481 = "坿"; static _4482 = "弣"; static _4483 = "浌"; static _4484 = "腑"; static _4465 = "鲱"; static _4485 = "梻";
	static _4486 = "俷"; static _4487 = "剕"; static _4488 = "悱"; static _4489 = "扉"; static _4490 = "琺"; static _4491 = "匪"; static _4492 = "茀"; static _4493 = "_9788"; static _4494 = "怫"; static _4495 = "砩"; static _4496 = "婦"; static _4497 = "栰"; static _4498 = "珐"; static _4499 = "紼"; static _4500 = "媍"; static _4501 = "孵"; static _4502 = "笩"; static _4503 = "尃"; static _4504 = "斐"; static _4505 = "筏"; static _4506 = "绯"; static _4507 = "痱"; static _4508 = "荴"; static _4509 = "蚥"; static _4510 = "怤"; static _4511 = "疺"; static _4512 = "腐"; static _4493 = "馡"; static _4513 = "坲";
	static _4514 = "厞"; static _4515 = "啡"; static _4516 = "昲"; static _4517 = "暃"; static _4518 = "罚"; static _4519 = "奜"; static _4520 = "哹"; static _4521 = "_9789"; static _4522 = "椱"; static _4523 = "伕"; static _4524 = "岪"; static _4525 = "罰"; static _4526 = "罸"; static _4527 = "俌"; static _4528 = "彿"; static _4529 = "扶"; static _4530 = "蕟"; static _4531 = "拊"; static _4532 = "曊"; static _4533 = "茷"; static _4534 = "镄"; static _4535 = "鐨"; static _4536 = "萯"; static _4537 = "葍"; static _4538 = "鳆"; static _4539 = "䣹"; static _4540 = "鉜"; static _4521 = "騑"; static _4541 = "䒇";
	static _4542 = "婓"; static _4543 = "婔"; static _4544 = "棐"; static _4545 = "榧"; static _4546 = "藅"; static _4547 = "屝"; static _4548 = "俘"; static _4549 = "_9790"; static _4550 = "偩"; static _4551 = "冨"; static _4552 = "捬"; static _4553 = "鍅"; static _4554 = "閥"; static _4555 = "刜"; static _4556 = "柎"; static _4557 = "敷"; static _4558 = "阀"; static _4559 = "柫"; static _4560 = "沸"; static _4561 = "髪"; static _4562 = "淝"; static _4563 = "萉"; static _4564 = "蚨"; static _4565 = "鮒"; static _4566 = "鰒"; static _4567 = "㘺"; static _4568 = "詂"; static _4549 = "飛"; static _4569 = "諨";
	static _4570 = "坻"; static _4571 = "弤"; static _4572 = "蚮"; static _4573 = "帶"; static _4574 = "咑"; static _4575 = "犊"; static _4576 = "獨"; static _4577 = "_9791"; static _4578 = "笃"; static _4579 = "堵"; static _4580 = "嘚"; static _4581 = "鎝"; static _4582 = "耷"; static _4583 = "赌"; static _4584 = "跺"; static _4585 = "鱽"; static _4586 = "哒"; static _4587 = "哚"; static _4588 = "帯"; static _4589 = "妲"; static _4590 = "蒂"; static _4591 = "䑯"; static _4592 = "曡"; static _4593 = "碟"; static _4594 = "黩"; static _4595 = "㙮"; static _4577 = "喋"; static _4596 = "㛊";
	static _4597 = "柢"; static _4598 = "砥"; static _4599 = "傣"; static _4600 = "帒"; static _4601 = "嗒"; static _4602 = "督"; static _4603 = "嘟"; static _4604 = "_9792"; static _4605 = "肚"; static _4606 = "毒"; static _4607 = "淂"; static _4608 = "搭"; static _4609 = "褡"; static _4610 = "牍"; static _4611 = "剁"; static _4612 = "釖"; static _4613 = "撘"; static _4614 = "惰"; static _4615 = "岱"; static _4616 = "荙"; static _4617 = "娣"; static _4618 = "迪"; static _4619 = "褋"; static _4620 = "谍"; static _4621 = "墩"; static _4622 = "㜓"; static _4604 = "諜"; static _4623 = "躱";
	static _4624 = "禘"; static _4625 = "靆"; static _4626 = "鴏"; static _4627 = "瀻"; static _4628 = "跶"; static _4629 = "楴"; static _4630 = "杜"; static _4631 = "_9793"; static _4632 = "椟"; static _4633 = "睹"; static _4634 = "德"; static _4635 = "答"; static _4636 = "垯"; static _4637 = "賭"; static _4638 = "挆"; static _4639 = "稻"; static _4640 = "墶"; static _4641 = "垛"; static _4642 = "艜"; static _4643 = "达"; static _4644 = "蹢"; static _4645 = "䱱"; static _4646 = "㻡"; static _4647 = "蹀"; static _4648 = "瀆"; static _4649 = "㟷"; static _4631 = "幉"; static _4650 = "墮";
	static _4651 = "谛"; static _4652 = "俤"; static _4653 = "貸"; static _4654 = "袋"; static _4655 = "汏"; static _4656 = "苐"; static _4657 = "阇"; static _4658 = "_9794"; static _4659 = "闍"; static _4660 = "渎"; static _4661 = "徳"; static _4662 = "鞑"; static _4663 = "靼"; static _4664 = "牘"; static _4665 = "刴"; static _4666 = "椡"; static _4667 = "迖"; static _4668 = "憜"; static _4669 = "逮"; static _4670 = "荅"; static _4671 = "締"; static _4672 = "偙"; static _4673 = "堞"; static _4674 = "惵"; static _4675 = "讀"; static _4676 = "㯚"; static _4658 = "牒"; static _4677 = "墯";
	static _4678 = "缔"; static _4679 = "黛"; static _4680 = "曃"; static _4681 = "叇"; static _4682 = "瘩"; static _4683 = "媂"; static _4684 = "鍍"; static _4685 = "_9795"; static _4686 = "荰"; static _4687 = "篤"; static _4688 = "锝"; static _4689 = "逹"; static _4690 = "蟽"; static _4691 = "蠹"; static _4692 = "哆"; static _4693 = "盜"; static _4694 = "鐽"; static _4695 = "咄"; static _4696 = "廗"; static _4697 = "韃"; static _4698 = "嫡"; static _4699 = "菧"; static _4700 = "殜"; static _4701 = "牃"; static _4702 = "琽"; static _4703 = "迏"; static _4685 = "鰈"; static _4704 = "䤪";
	static _4705 = "给"; static _4706 = "该"; static _4707 = "該"; static _4708 = "钙"; static _4709 = "旮"; static _4710 = "估"; static _4711 = "姑"; static _4712 = "_9796"; static _4713 = "孤"; static _4714 = "咕"; static _4715 = "鎶"; static _4716 = "魀"; static _4717 = "尜"; static _4718 = "骨"; static _4719 = "墎"; static _4720 = "髙"; static _4721 = "錷"; static _4722 = "濄"; static _4723 = "鈣"; static _4724 = "嘠"; static _4725 = "鮭"; static _4726 = "騩"; static _4727 = "佫"; static _4728 = "鬲"; static _4729 = "愲"; static _4730 = "胍"; static _4712 = "滆"; static _4731 = "過";
	static _4732 = "給"; static _4733 = "盖"; static _4734 = "槪"; static _4735 = "溉"; static _4736 = "噶"; static _4737 = "鸪"; static _4738 = "菇"; static _4739 = "_9797"; static _4740 = "辜"; static _4741 = "蓇"; static _4742 = "鴿"; static _4743 = "尬"; static _4744 = "釓"; static _4745 = "钴"; static _4746 = "蝈"; static _4747 = "槁"; static _4748 = "乫"; static _4749 = "鍋"; static _4750 = "概"; static _4751 = "嘎"; static _4752 = "閨"; static _4753 = "闺"; static _4754 = "個"; static _4755 = "嗝"; static _4756 = "崓"; static _4757 = "剮"; static _4739 = "嗰"; static _4758 = "蔮";
	static _4759 = "陔"; static _4760 = "瓂"; static _4761 = "漑"; static _4762 = "槩"; static _4763 = "伽"; static _4764 = "呱"; static _4765 = "轱"; static _4766 = "_9798"; static _4767 = "菰"; static _4768 = "軲"; static _4769 = "阁"; static _4770 = "胳"; static _4771 = "呷"; static _4772 = "酤"; static _4773 = "掴"; static _4774 = "膏"; static _4775 = "轧"; static _4776 = "帼"; static _4777 = "蓋"; static _4778 = "咖"; static _4779 = "龜"; static _4780 = "鐀"; static _4781 = "塥"; static _4782 = "彁"; static _4783 = "崮"; static _4784 = "褂"; static _4766 = "謌"; static _4785 = "菓";
	static _4786 = "岌"; static _4787 = "亟"; static _4788 = "掲"; static _4789 = "秸"; static _4790 = "郆"; static _4791 = "巈"; static _4792 = "鵴"; static _4793 = "_9799"; static _4794 = "橘"; static _4795 = "跼"; static _4796 = "榤"; static _4797 = "椵"; static _4798 = "嘏"; static _4799 = "淗"; static _4800 = "碣"; static _4801 = "澆"; static _4802 = "徦"; static _4803 = "鶛"; static _4804 = "椄"; static _4805 = "婽"; static _4806 = "亀"; static _4807 = "廆"; static _4808 = "擱"; static _4809 = "愅"; static _4810 = "痼"; static _4811 = "掛"; static _4793 = "镉"; static _4812 = "腘";
	static _4813 = "摡"; static _4814 = "丐"; static _4815 = "豥"; static _4816 = "賅"; static _4817 = "钆"; static _4818 = "毂"; static _4819 = "稒"; static _4820 = "_9800"; static _4821 = "篐"; static _4822 = "鴣"; static _4823 = "茖"; static _4824 = "軈"; static _4825 = "凩"; static _4826 = "鮕"; static _4827 = "囻"; static _4828 = "羔"; static _4829 = "玍"; static _4830 = "國"; static _4831 = "絯"; static _4832 = "尕"; static _4833 = "槻"; static _4834 = "樻"; static _4835 = "搁"; static _4836 = "挌"; static _4837 = "㾶"; static _4838 = "啩"; static _4820 = "㗆"; static _4839 = "腂";
	static _4840 = "嘿"; static _4841 = "塰"; static _4842 = "胲"; static _4843 = "嗐"; static _4844 = "澅"; static _4845 = "黒"; static _4846 = "惚"; static _4847 = "_9801"; static _4848 = "冱"; static _4849 = "匢"; static _4850 = "䒩"; static _4851 = "猾"; static _4852 = "婲"; static _4853 = "呼"; static _4854 = "吙"; static _4855 = "恏"; static _4856 = "畫"; static _4857 = "豁"; static _4858 = "䓳"; static _4859 = "婳"; static _4860 = "踝"; static _4861 = "淮"; static _4862 = "闔"; static _4863 = "颌"; static _4864 = "戸"; static _4865 = "奐"; static _4847 = "訸"; static _4866 = "嚯";
	static _4867 = "㤥"; static _4868 = "㧡"; static _4869 = "嚇"; static _4870 = "阂"; static _4871 = "劃"; static _4872 = "唬"; static _4873 = "唿"; static _4874 = "_9802"; static _4875 = "垀"; static _4876 = "壷"; static _4877 = "劾"; static _4878 = "哗"; static _4879 = "嘩"; static _4880 = "壺"; static _4881 = "藿"; static _4882 = "㠙"; static _4883 = "埖"; static _4884 = "惑"; static _4885 = "貉"; static _4886 = "嫿"; static _4887 = "壊"; static _4888 = "瀤"; static _4889 = "渮"; static _4890 = "閤"; static _4891 = "魱"; static _4892 = "貛"; static _4874 = "鸖"; static _4893 = "窢";
	static _4894 = "惒"; static _4895 = "萂"; static _4896 = "贺"; static _4897 = "鉌"; static _4898 = "杹"; static _4899 = "媩"; static _4900 = "戶"; static _4901 = "_9803"; static _4902 = "枑"; static _4903 = "泘"; static _4904 = "菏"; static _4905 = "桦"; static _4906 = "椛"; static _4907 = "沪"; static _4908 = "霍"; static _4909 = "㕺"; static _4910 = "畵"; static _4911 = "曤"; static _4912 = "嗬"; static _4913 = "樺"; static _4914 = "壞"; static _4915 = "懐"; static _4916 = "何"; static _4917 = "哬"; static _4918 = "鰗"; static _4919 = "換"; static _4901 = "鶴"; static _4920 = "臛";
	static _4921 = "潶"; static _4922 = "嗨"; static _4923 = "閡"; static _4924 = "骇"; static _4925 = "蝦"; static _4926 = "洄"; static _4927 = "琥"; static _4928 = "_9804"; static _4929 = "壶"; static _4930 = "胡"; static _4931 = "壑"; static _4932 = "哈"; static _4933 = "奤"; static _4934 = "鹘"; static _4935 = "镬"; static _4936 = "灏"; static _4937 = "壕"; static _4938 = "蒿"; static _4939 = "亥"; static _4940 = "害"; static _4941 = "_9805"; static _4942 = "_9806"; static _4943 = "懷"; static _4944 = "耲"; static _4942 = "啝"; static _4941 = "姀"; static _4945 = "虖"; static _4946 = "槵"; static _4928 = "靍"; static _4947 = "矐";
	static _4948 = "齃"; static _4949 = "骸"; static _4950 = "頜"; static _4951 = "醢"; static _4952 = "蛤"; static _4953 = "洃"; static _4954 = "浒"; static _4955 = "_9807"; static _4956 = "葫"; static _4957 = "箎"; static _4958 = "阖"; static _4959 = "铪"; static _4960 = "鉿"; static _4961 = "扈"; static _4962 = "攉"; static _4963 = "號"; static _4964 = "皓"; static _4965 = "淏"; static _4966 = "魺"; static _4967 = "妎"; static _4968 = "_9808"; static _4969 = "柇"; static _4970 = "槐"; static _4971 = "卉"; static _4969 = "柇"; static _4968 = "盉"; static _4972 = "鶦"; static _4973 = "煥"; static _4955 = "靎"; static _4974 = "钬";
	static _4975 = "粭"; static _4976 = "懈"; static _4977 = "海"; static _4978 = "叚"; static _4979 = "瑕"; static _4980 = "誨"; static _4981 = "煦"; static _4982 = "_9809"; static _4983 = "栩"; static _4984 = "蝴"; static _4985 = "褐"; static _4986 = "硖"; static _4987 = "埉"; static _4988 = "瑚"; static _4989 = "嗥"; static _4990 = "嚎"; static _4991 = "儫"; static _4992 = "伙"; static _4993 = "濠"; static _4994 = "籇"; static _4995 = "龢"; static _4996 = "_9810"; static _4997 = "櫰"; static _4998 = "恵"; static _4996 = "鹤"; static _4995 = "靏"; static _4999 = "鹕"; static _5000 = "㪱"; static _4982 = "龢"; static _5001 = "鈥";
	static _5002 = "桅"; static _5003 = "溈"; static _5004 = "艉"; static _5005 = "崴"; static _5006 = "咓"; static _5007 = "偽"; static _5008 = "霧"; static _5009 = "_9811"; static _5010 = "熓"; static _5011 = "無"; static _5012 = "萎"; static _5013 = "砙"; static _5014 = "袜"; static _5015 = "牾"; static _5016 = "菋"; static _5017 = "蜈"; static _5018 = "娲"; static _5019 = "茣"; static _5020 = "歪"; static _5021 = "蛙"; static _5022 = "炜"; static _5023 = "梶"; static _5024 = "硪"; static _5025 = "斡"; static _5026 = "吳"; static _5027 = "佤"; static _5009 = "倭"; static _5028 = "偓";
	static _5029 = "縅"; static _5030 = "偉"; static _5031 = "捖"; static _5032 = "脘"; static _5033 = "哇"; static _5034 = "潙"; static _5035 = "鹜"; static _5036 = "_9812"; static _5037 = "汚"; static _5038 = "钨"; static _5039 = "渦"; static _5040 = "搲"; static _5041 = "㼘"; static _5042 = "瞴"; static _5043 = "蝸"; static _5044 = "莴"; static _5045 = "㧚"; static _5046 = "臥"; static _5047 = "晥"; static _5048 = "娃"; static _5049 = "僞"; static _5050 = "偎"; static _5051 = "幄"; static _5052 = "涡"; static _5053 = "烏"; static _5054 = "瓾"; static _5036 = "涹"; static _5055 = "窩";
	static _5056 = "衵";static _5057 = "釼";static _5058 = "鋭";static _5059 = "叡";static _5060 = "蒅";static _5061 = "芿";static _5062 = "壡";static _5063 = "_9813";static _5064 = "瑞";static _5065 = "睿";static _5066 = "橍";static _5067 = "㜣";static _5068 = "呥";static _5069 = "桡";static _5070 = "嬈";static _5071 = "娆";static _5072 = "嘫";static _5073 = "繞";static _5074 = "荛";static _5075 = "媣";static _5076 = "饒";static _5077 = "饶";static _5078 = "軟";static _5079 = "朊";static _5080 = "䦞";static _5081 = "蚺";static _5063 = "㠈";static _5082 = "閠";
	static _5083 = "驲";static _5084 = "䒤";static _5085 = "芮";static _5086 = "蘂";static _5087 = "姌";static _5088 = "銳";static _5089 = "蘃";static _5090 = "_9814";static _5091 = "润";static _5092 = "潤";static _5093 = "瞤";static _5094 = "䎃";static _5095 = "䤡";static _5096 = "㑱";static _5097 = "傛";static _5098 = "䈶";static _5099 = "橪";static _5100 = "榮";static _5101 = "瀜";static _5102 = "髯";static _5103 = "瑢";static _5104 = "鎔";static _5105 = "蠑";static _5106 = "蝾";static _5107 = "阮";static _5108 = "繎";static _5090 = "閏";static _5109 = "膶";
	static _5110 = "跐"; static _5111 = "骴"; static _5112 = "偨"; static _5113 = "蔡"; static _5114 = "嚓"; static _5115 = "佌"; static _5116 = "趗"; static _5117 = "_9815"; static _5118 = "䛤"; static _5119 = "促"; static _5120 = "茦"; static _5121 = "擦"; static _5122 = "攃"; static _5123 = "猝"; static _5124 = "蹉"; static _5125 = "嘈"; static _5126 = "財"; static _5127 = "鎈"; static _5128 = "綵"; static _5129 = "棌"; static _5130 = "䗹"; static _5131 = "醋"; static _5132 = "慈"; static _5133 = "鴜"; static _5134 = "㩍"; static _5135 = "冊"; static _5136 = "楱"; static _5137 = "參"; static _5117 = "廁"; static _5138 = "挫";
	static _5139 = "佽"; static _5140 = "栨"; static _5141 = "啋"; static _5142 = "埰"; static _5143 = "婇"; static _5144 = "垐"; static _5145 = "䟟"; static _5146 = "_9816"; static _5147 = "䃚"; static _5148 = "蔟"; static _5149 = "侧"; static _5150 = "宷"; static _5151 = "䴭"; static _5152 = "簇"; static _5153 = "搓"; static _5154 = "嶆"; static _5155 = "採"; static _5156 = "錯"; static _5157 = "睬"; static _5158 = "寀"; static _5159 = "䳄"; static _5160 = "踿"; static _5161 = "鮆"; static _5162 = "雌"; static _5163 = "側"; static _5164 = "測"; static _5165 = "湊"; static _5166 = "骖"; static _5146 = "恻"; static _5167 = "莝";
	static _5168 = "玼"; static _5169 = "笧"; static _5170 = "䐆"; static _5171 = "䌽"; static _5172 = "傪"; static _5173 = "䨏"; static _5174 = "刌"; static _5175 = "_9817"; static _5176 = "撮"; static _5177 = "忖"; static _5178 = "厠"; static _5179 = "黲"; static _5180 = "璨"; static _5181 = "拵"; static _5182 = "脞"; static _5183 = "曺"; static _5184 = "㜗"; static _5185 = "瑳"; static _5186 = "倸"; static _5187 = "㺑"; static _5188 = "䖪"; static _5189 = "矬"; static _5190 = "詞"; static _5191 = "賜"; static _5192 = "䈟"; static _5193 = "惻"; static _5194 = "籿"; static _5195 = "黪"; static _5175 = "粣"; static _5196 = "䱜";
	
	
	
	
	static _5197 = "痴"; static _5198 = "筂"; static _5199 = "䓱"; static _5200 = "钗"; static _5201 = "衩"; static _5202 = "翅"; static _5203 = "憷"; static _5204 = "_9818"; static _5205 = "橱"; static _5206 = "檚"; static _5207 = "莗"; static _5208 = "搽"; static _5209 = "汊"; static _5210 = "櫉"; static _5211 = "龊"; static _5212 = "鈔"; static _5213 = "嵖"; static _5214 = "戳"; static _5215 = "釵"; static _5216 = "檫"; static _5217 = "齒"; static _5218 = "捶"; static _5219 = "槌"; static _5220 = "硨"; static _5221 = "車"; static _5222 = "惷"; static _5223 = "铲"; static _5204 = "辰"; static _5224 = "㵞";
	static _5225 = "耻"; static _5226 = "赤"; static _5227 = "肞"; static _5228 = "訍"; static _5229 = "猹"; static _5230 = "蚩"; static _5231 = "櫥"; static _5232 = "_9819"; static _5233 = "泏"; static _5234 = "滀"; static _5235 = "蛼"; static _5236 = "䟕"; static _5237 = "靫"; static _5238 = "滁"; static _5239 = "齪"; static _5240 = "嘲"; static _5241 = "蹅"; static _5242 = "踔"; static _5243 = "芆"; static _5244 = "鑔"; static _5245 = "齝"; static _5246 = "陲"; static _5247 = "箠"; static _5248 = "茞"; static _5249 = "宬"; static _5250 = "箺"; static _5251 = "谗"; static _5232 = "䆣"; static _5252 = "茺";
	static _5253 = "伬"; static _5254 = "笞"; static _5255 = "犲"; static _5256 = "豺"; static _5257 = "摻"; static _5258 = "呎"; static _5259 = "絀"; static _5260 = "_9820"; static _5261 = "幮"; static _5262 = "雏"; static _5263 = "澈"; static _5264 = "緾"; static _5265 = "鏟"; static _5266 = "绌"; static _5267 = "綽"; static _5268 = "窼"; static _5269 = "婵"; static _5270 = "绰"; static _5271 = "喍"; static _5272 = "嬋"; static _5273 = "齔"; static _5274 = "齓"; static _5275 = "㢮"; static _5276 = "俥"; static _5277 = "唓"; static _5278 = "蹰"; static _5279 = "潺"; static _5260 = "陳"; static _5280 = "銃";
	static _5281 = "橴"; static _5282 = "姿"; static _5283 = "溨"; static _5284 = "載"; static _5285 = "咂"; static _5286 = "咨"; static _5287 = "鎺"; static _5288 = "_9821"; static _5289 = "族"; static _5290 = "卒"; static _5291 = "泽"; static _5292 = "砸"; static _5293 = "攒"; static _5294 = "崒"; static _5295 = "㛗"; static _5296 = "枣"; static _5297 = "濽"; static _5298 = "侳"; static _5299 = "傤"; static _5300 = "攢"; static _5301 = "菑"; static _5302 = "資"; static _5303 = "杍"; static _5304 = "椔"; static _5305 = "嘖"; static _5306 = "則"; static _5307 = "椊"; static _5308 = "贊"; static _5288 = "嫧"; static _5309 = "咗";
	static _5310 = "籽"; static _5311 = "澬"; static _5312 = "儎"; static _5313 = "哉"; static _5314 = "咱"; static _5315 = "秄"; static _5316 = "崪"; static _5317 = "_9822"; static _5318 = "菹"; static _5319 = "葅"; static _5320 = "仄"; static _5321 = "瓒"; static _5322 = "簮"; static _5323 = "踤"; static _5324 = "蓙"; static _5325 = "栆"; static _5326 = "暫"; static _5327 = "祚"; static _5328 = "宰"; static _5329 = "儧"; static _5330 = "孜"; static _5331 = "諮"; static _5332 = "榟"; static _5333 = "淄"; static _5334 = "崱"; static _5335 = "澤"; static _5336 = "詛"; static _5337 = "襸"; static _5317 = "蔶"; static _5338 = "袏";
	static _5339 = "倁"; static _5340 = "淔"; static _5341 = "窄"; static _5342 = "债"; static _5343 = "喳"; static _5344 = "潪"; static _5345 = "蕏"; static _5346 = "_9823"; static _5347 = "篴"; static _5348 = "逐"; static _5349 = "鹧"; static _5350 = "楂"; static _5351 = "咋"; static _5352 = "竺"; static _5353 = "汋"; static _5354 = "垗"; static _5355 = "炸"; static _5356 = "卓"; static _5357 = "債"; static _5358 = "紥"; static _5359 = "滯"; static _5360 = "职"; static _5361 = "挚"; static _5362 = "禎"; static _5363 = "偵"; static _5364 = "筯"; static _5365 = "嶄"; static _5346 = "鍺"; static _5366 = "涿";
	static _5367 = "肢"; static _5368 = "雉"; static _5369 = "宅"; static _5370 = "摘"; static _5371 = "紮"; static _5372 = "職"; static _5373 = "洙"; static _5374 = "_9824"; static _5375 = "侏"; static _5376 = "拄"; static _5377 = "鷓"; static _5378 = "搾"; static _5379 = "札"; static _5380 = "柷"; static _5381 = "妰"; static _5382 = "燳"; static _5383 = "榨"; static _5384 = "槕"; static _5385 = "斋"; static _5386 = "拃"; static _5387 = "犆"; static _5388 = "胑"; static _5389 = "掷"; static _5390 = "镇"; static _5391 = "鎮"; static _5392 = "誅"; static _5393 = "輾"; static _5374 = "锗"; static _5394 = "啄";
	
	
	
	
	
	
	
	static _5395 = "飢"; static _5396 = "蜛";
	static _5397 = "虮"; static _5398 = "裾";
	static _5399 = "瘯"; static _5400 = "蹴"; static _5401 = "蹙";
	static _5402 = "組"; static _5403 = "镞";
	static _5404 = "齊"; static _5405 = "浀";
	static _5406 = "騎"; static _5407 = "粬";
	static _5408 = "氣"; static _5409 = "蛴";
	
	
	static _5410 = "簱";
	static _5411 = "簯";
	static _5412 = "籏";
	static _5413 = "鳮";
	static _5414 = "鶏";



	static _5415(_3786)
	{
		if (_3786 == this._3862 || _3786 == this._3863 || _3786 == this._3864)
			return true;
		return false;
	}
	static _5416(_3786)
	{
		if (_2167._5417(_3786))
			_3786 = _2167._5418(_3786);
		switch (_3786)
		{
			case 'b': return _2167._3862;
			case 'd': return _2167._3863;
			case 'g': return _2167._3864;
		}
	}

	static _5419(pronunciation)
	{
		let _3778, _3779, _3780, _3781, _3782;
		[_3778, _3779, _3780, _3781, _3782] = pronunciation._3843();
		let _2165;
		
		
		
		
		if (_3778.length)
			return true;
		_2165 = _3779;
		if (_2165)
		{
			let _5420;
			_5420 = _2165[0];
			if (_2167._5421(_5420))
				return true;
		}
		return false;
	}
	static _5422(pronunciation)
	{
		let _3778, _3779, _3780, _3781, _3782;
		[_3778, _3779, _3780, _3781, _3782] = pronunciation._3843();

		let _2165;
		
		
		
		
		if (_3782.length)
			return true;
		_2165 = _3781;
		if (_2165)
		{
			_2165 = _2165[_2165.length - 1];
			if (_2167._5421(_2165))
				return true;
		}
		return false;
	}
	static _5423 =
		[
			
			'p', 'b', 'p̪', 'b̪', 't̼', 'd̼', 't', 'd', 'ʈ', 'ɖ', 'c', 'ɟ', 'k', 'ɡ', 'q', 'ɢ', 'ʡ', 'ʔ',
			'pʰ', 'tʰ', 'kʰ'
		];
	static _5424 =
		[
			
			
			's', 'z', 'ʃ', 'ʒ', 'ʂ', 'ʐ', 'ɕ', 'ɕʷ', this._3706, 'ʑ','ʑʷ', this._3707,
			
			'ɸ', 'β', 'f', 'v', 'θ̼', 'ð̼', 'θ', 'ð', 'θ̠', 'ð̠', 'ɹ̠̊˔', 'ɹ̠˔', 'ɻ˔', 'ç', 'ʝ', 'x', 'ɣ', '_9825', 'ʁ', 'ħ', 'ʕ', 'ʜ', 'ʢ', 'h', 'ɦ'
		];
	static _5425 =
		[
			
			'ʣ', 'ʦ', 'ʥ', 'ʤ', 'ʨ', 'ʨʷ', this._3704, 'ʧ',
			'ʦʰ', 'ʧʰ', 'ʨʰ', 'ʨʷʰ', this._3703,
			
			'dɹ', 'tɹ̥ ', 'tɹ̥ʷ', 'dr', 'tr', 'dɹʷ', 'tʂ',
			'tɹ̥ʷʰ', 'tɹ̥ʰ', 'tʂʰ',
			
			'ts', 'dz', 't̠ʃ', 'd̠ʒ', 'ʈʂ', 'ɖʐ', 'tɕ', 'tɕʷ', 'dʑ', 'dʑʷ',
			'tʃ', 'dʒ',
			
			'pɸ', 'bβ', 'p̪f', 'b̪v', 't̪θ', 'd̪ð', 'tɹ̝̊', 'dɹ̝ ', 't̠ɹ̠̊˔', 'd̠ɹ̠˔', 'cç', 'ɟʝ', 'kx', 'ɡɣ', '_9826', 'ʡʢ', 'ʔh',
			'pf', 'bv', 'tθ', 'dð', 'tɹ̠̊˔', 'dɹ̠˔'
		];
	static _1385()
	{
		function _5426(_1670)
		{
			for (let _1051 = 0; _1051 < _1670.length; _1051++)
				_1670[_1051] = this._5427(_1670[_1051]);
		}
		_5426.call(this, this._5423);
		_5426.call(this, this._5424);
		_5426.call(this, this._5425);
	}
	static _5428(_2165)
	{
		if (!_2165)
			return false;
		_2165 = this._5427(_2165);
		let _5429;
		_5429 = this._5423;
		for (let _5430 = 0; _5430 < _5429.length; _5430++)
			if (_5429[_5430] == _2165)
				return true;
		return false;
	}
	static _5431(_2165)
	{
		if (!_2165)
			return false;
		_2165 = this._5427(_2165);
		return this._5424.includes(_2165);
	}
	static _5432(_2165)
	{
		if (!_2165)
			return false;
		_2165 = this._5427(_2165);
		let _5433;
		_5433 = this._5425;
		for (let _5430 = 0; _5430 < _5433.length; _5430++)
			if (_5433[_5430] == _2165)
				return true;
		return false;
	}
	static _5434(_2165)
	{
		if (_2165 == "m" || _2165 == "ɱ" || _2165 == "n" || _2165 == "ɳ" || _2165 == "ɲ" || _2165 == "ŋ" || _2165 == "ɴ")
			return true;
		if (_2165 == this._4032 || _2165 == this._4033 || _2165 == this._3641 )
			return true;
		if (this._5435(_2165) || this._5436(_2165) || this._5437(_2165))
			return true;
		return false;
	}
	static _5438 = [["p", _2167._3821], ["t", _2167._3822], ["k", _2167._3823], ["ʦ", _2167._3824], ["ʧ", _2167._3825], ["ʨ", _2167._3702], [_2167._3819, _2167._3818], [_2167._3866, _2167._3885]];
	static _3690(_2165)
	{
		for (let _1051 = 0; _1051 < this._5438.length; _1051++)
		{
			let _5439;
			_5439 = this._5438[_1051];
			if (_5439[0] == _2165 || _5439[1] == _2165)
				return true;
		}
		return false;
	}
	static _3691(_2165)
	{
		for (let _1051 = 0; _1051 < this._5438.length; _1051++)
		{
			let _5439;
			_5439 = this._5438[_1051];
			if (_5439[0] == _2165)
				return _5439[1];
		}
		return _2165;
	}
	static _5440(_2165)
	{
		for (let _1051 = 0; _1051 < this._5438.length; _1051++)
		{
			let _5439;
			_5439 = this._5438[_1051];
			if (_5439[1] == _2165)
				return true;
		}
		return false;
	}
	static _5441(_5442)
	{
		switch (_5442)
		{
			case 'b': return 'p';
			case 'd': return 't';
			case 'g': return 'k';
		}
	}
	static _5443(_5444)
	{
		switch (_5444)
		{
			case 'p': case _2167._3821: return 'b';
			case 't': case _2167._3822: return 'd';
			case 'k': case _2167._3823: return 'g';
		}
		return null;
	}
	static _5445(_388)
	{
		if (_388 == this._5446)
			return true;
		return [
			'i' ,
			'e' , 'ɪ' , 'ɨ' ,
			'ɛ' , this._3861,
			'æ' , 'a' , 'ɯ' ,
			'ɤ' , 'ə' , 'ɜ' , 'ɐ' ,
			'ʌ' ,
			'ɑ' , 'ä' ,
			'ʅ', 'ɿ'
		].includes(_388);
	}
	static _5447(_388)
	{
		if (_388 == this._3872 || _388 == this._3874 || _388 == this._3820 || this._5448(_388) ||  _388 == this._3879 || _388 == this._3881)
			return true;
		if (_388 == this._3873 || _388 == this._3875 || _388 == this._3882 || this._5449(_388) ||  _388 == this._3883 || _388 == this._3884)
			return true;
		return false;
	}
	static _5450(_388)
	{
		if (this._5447(_388))
			return true;
		return [
			'y' , 'œ' ,
			'ø' , 'ɶ' ,
			'u', 'ʊ', 'ʋ',
			'o' , this._3649 , 'ɵ' ,
			'ɔ', 'ɒ'
		].includes(_388);
	}
	static _5451(_3786)
	{
		switch (_3786)
		{
			case 'y': return 'i';
			case 'ø': return 'e';
			case 'œ': return 'ɛ';
			case 'ɶ': return 'a';
			case 'u': return 'ɯ';
			case 'o': return 'ɤ';
			case 'ɔ': return 'ʌ';
			case 'ɒ': return 'ɑ';
		}
	}
	static _5452(_3786)
	{
		switch (_3786)
		{
			case 'i': return 'y';
			case 'e': return 'ø';
			case 'ɛ': return 'œ';
			case 'a': return 'ɶ';
			case 'ɯ': return 'u';
			case 'ɤ': return 'o';
			case 'ʌ': return 'ɔ';
			case 'ɑ': return 'ɒ';
		}
	}
	static _5453(_3642)
	{
		return ['ɛ', this._3861, 'æ', 'a', 'œ', 'ɶ', 'ɜ', 'ɞ', 'ɐ', 'ä', 'ʌ', 'ɑ', 'o', this._3649, 'ɵ', 'ɔ', 'ɒ'].includes(_3642);
    }
	static _5454(_3642)
	{
		
		return !this._5453(_3642);
    }
	
	static _5455(_3786, _5456, _1978)
	{
		if (_3786 == _1978)
			return true;
		for (let _1051 = 0; _1051 < _5456.length; _1051++)
			if (_5456[_1051]._3688 == _3786)
				return true;
		return false;
	}
	static _5457(_3642, _5456)
	{
		for (let _1051 = 0; _1051 < _5456.length; _1051++)
		{
			let _2067 = _5456[_1051];
			if (_2067._3642 == _3642)
				return _2067._3688;
		}
	}
	static _5458(_5459, _5456)
	{
		for (let _1051 = 0; _1051 < _5456.length; _1051++)
		{
			let _2067 = _5456[_1051];
			if (_2067._3688 == _5459)
				return _2067._3642;
		}
	}
	static _5456 = [{ _3642: 'i', _3688: _2167._5460 }, { _3642: 'ɯ', _3688: _2167._5461 }, { _3642: 'ɛ', _3688: _2167._5462 }, { _3642: 'a', _3688: _2167._5463 }, { _3642: 'e', _3688: _2167._5464 }, { _3642: 'o', _3688: _2167._5465 }, { _3642: 'u', _3688: _2167._5466 }, { _3642: 'ə', _3688: _2167._5467 }, { _3642: 'æ', _3688: _2167._5468 }, { _3642: 'ø', _3688: _2167._5469 }, { _3642: 'œ', _3688: _2167._5470 }, { _3642: 'ɔ', _3688: _2167._5471 }, { _3642: 'ɛ', _3688: _2167._5462 }, { _3642: 'ʌ', _3688: _2167._5472 }, { _3642: 'ɒ', _3688: _2167._5473 }, { _3642: 'ɤ', _3688: _2167._5474 }, { _3642: 'ɶ', _3688: _2167._5475 }, { _3642: 'ɑ', _3688: _2167._5476 }, { _3642: _2167._3649, _3688: _2167._5477 }, { _3642: _2167._3861, _3688: _2167._5478 }, { _3642: 'ä', _3688: _2167._5479 }, { _3642: 'ɪ', _3688: _2167._5480 }, { _3642: 'ɨ', _3688: _2167._5481 }, { _3642: 'ə', _3688: _2167._5467 }, { _3642: 'ɜ', _3688: _2167._5482 }, { _3642: 'ʊ', _3688: _2167._5483 }, { _3642: 'ɐ', _3688: _2167._5484 }, { _3642: 'œ', _3688: _2167._5470 }, { _3642: 'ɵ', _3688: _2167._5485 }];
	static _5486(_3786) { return this._5455(_3786, this._5456, 'h'); }
	static _5487(_3642) { return this._5457(_3642, this._5456); }
	static _5488(_5459) { return this._5458(_5459, this._5456); }

	static _5489 = [{ _3642: 'i', _3688: _2167._5490 }, { _3642: 'ɯ', _3688: _2167._5491 }, { _3642: 'ɛ', _3688: _2167._5492 }, { _3642: 'a', _3688: _2167._5493 }, { _3642: 'e', _3688: _2167._5494 }, { _3642: 'o', _3688: _2167._5495 }, { _3642: 'u', _3688: _2167._5496 }, { _3642: 'æ', _3688: _2167._5497 }, { _3642: 'ø', _3688: _2167._5498 }, { _3642: 'œ', _3688: _2167._5499 }, { _3642: 'ɔ', _3688: _2167._5500 }, { _3642: 'ɛ', _3688: _2167._5492 }, { _3642: 'ʌ', _3688: _2167._5501 }, { _3642: 'ɒ', _3688: _2167._5502 }, { _3642: 'ɤ', _3688: _2167._5503 }, { _3642: 'ɶ', _3688: _2167._5504 }, { _3642: 'ɑ', _3688: _2167._5505 }, { _3642: _2167._3649, _3688: _2167._5506 }, { _3642: _2167._3861, _3688: _2167._5507 }, { _3642: 'ä', _3688: _2167._5508 }, { _3642: 'ɪ', _3688: _2167._5509 }, { _3642: 'ɨ', _3688: _2167._5510 }, { _3642: 'ə', _3688: _2167._5511 }, { _3642: 'ɜ', _3688: _2167._5512 }, { _3642: 'ʊ', _3688: _2167._5513 }, { _3642: 'ɐ', _3688: _2167._5514 }, { _3642: 'œ', _3688: _2167._5499 }, { _3642: 'ɵ', _3688: _2167._5515 }];
	static _5516(_3786) { return this._5455(_3786, this._5489, 'x'); }
	static _5517(_3642) { return this._5457(_3642, this._5489); }
	static _5518(_5519) { return this._5458(_5519, this._5489); }

	static _5520 = [{ _3642: 'i', _3688: 'ɕ' }, { _3642: 'y', _3688: _2167._3706 }];
	static _5521(_3786) { return this._5455(_3786, this._5520, 'ɕ'); }
	static _5522(_3642) { return this._5457(_3642, this._5520); }
	static _5523(_5520) { return this._5458(_5520, this._5520); }

	
	
	
	static _5524(_3786)
	{
		if (this._5486(_3786) || this._5516(_3786) || this._5521(_3786))
			return true;
		return false;
	}
	
	
	
	static _5525(_3642, _5526)
	{
		if (_5526=='h')
			return this._5487(_3642);
		if (_5526=='x')
			return this._5517(_3642);
		if (_5526 =='ɕ')
			return 'ɕ';
		if (_5526 == this._3706)
			return this._3706;
	}
	static _5527(_5528)
	{
		if (this._5486(_5528))
			return this._5488(_5528);
		if (this._5516(_5528))
			return this._5518(_5528);
		if (this._5521(_5528))
			return this._5523(_5528);
	}
	
	
	static _3619(_2165)
	{
		if (_2165 == 'ɾ' || _2165 == 'ɺ' || this._5529(_2165))
			return false;
		if (_2165 == 'ɹ' || _2165 == this._3820 || this._5448(_2165))
			return false;
		if (this._3620(_2165))
			return true;
		if (_2165 == 'v')
			return true;
		if (this._5530(_2165))
			return true;
		return false;
	}
	static _3620(_2165)
	{
		if (_2165 == "ð" || _2165 == "z" || _2165 == "ʒ" || _2165 == "ʐ" || _2165 == "ʑ")
			return true;
		if (_2165 == "ᵭ" || _2165 == this._3860 || _2165 == "Ȝ" || _2165 == "ɀ")
			return true;
		if (_2165 == "ɹ" || _2165 == "ɾ" || _2165 == 'ɺ')
			return true;
		if (_2165 == "ر")
			return true;
		if (_2165 == _2167._3879 || _2165 == _2167._3872 || _2165 == _2167._3881 || _2165 == _2167._3874 )
			return true;
		if (_2165 == _2167._3883 || _2165 == _2167._3873 || _2165 == _2167._3884 || _2165 == _2167._3875)
			return true;
		if (_2165 == _2167._3820 || _2167._5448(_2165))
			return true;
		if (_2165 == _2167._3882 || _2167._5449(_2165))
			return true;
		return false;
	}
	static _5531(_5532)
	{
		switch (_5532)
		{
			case 'ð': return 'θ';
			case 'z': return 's';
			case 'ʒ': return 'ʃ';
			case 'ʐ': return 'ʂ';
			case 'ʑ': return 'ɕ';

			case "ɹ": return _2167._3868;
			case "ɾ": return _2167._3869;

			case this._3879: return this._3878;
			case this._3872: return this._3876;
			case this._3881: return this._3880;
			case this._3874: return this._3877;

			case _2167._3820: return _2167._3871;
		}
		return null;
    }
	
	
	static _5533 = "θsʃʂ" + _2167._3868 + _2167._3869 + _2167._3878 + _2167._3876 + _2167._3880 + _2167._3877 + _2167._3871;
	static _5534(_1660)
	{
		return this._5533.includes(_1660);
	}
	static _5535(_5536)
	{
		switch (_5536)
		{
			case 'θ': return 'ð';
			case 's': return 'z';
			case 'ʃ': return 'ʒ';
			case 'ʂ': return 'ʐ';
			case 'ɕ': return 'ʑ';

			case _2167._3868: return "ɹ";
			case _2167._3869: return "ɾ";

			case this._3878: return this._3879;
			case this._3876: return this._3872;
			case this._3880: return this._3881;
			case this._3877: return this._3874;

			case _2167._3871: return _2167._3820;
		}
		return null;
	}
	static _5537(_5538)
	{
		switch (_5538)
		{
			case 'θ': return this._3878;
			case 'ð': return this._3879;
			case 's': return this._3876;
			case 'z': return this._3872;
			case this._3860: return this._3873;
			case 'ʃ': return this._3880;
			case 'ʒ': return this._3881;
			case 'ʂ': return this._3877;
			case 'ʐ': return this._3874;
			case 'ɀ': return this._3875;
			
			
			case _2167._3868: return _2167._3871;       
			case "ɹ":    return _2167._3820;    
			case "ر": return _2167._3882;    
			case "ᵭ": return _2167._3883;    
			case "Ȝ": return _2167._3884;    
			
			
		}
		return null;
    }
	static _5539(_3688)
	{
		switch (_3688)
		{
			case 's':
			case 'z':
				return 'ɿ';
			case 'ʂ':
			case 'ʐ':
				return 'ʅ';
			case this._3876:
			case this._3872:
			case this._3877:
			case this._3874:
			case this._5540:
			case this._5541:
			case this._5542:
			case this._5543:
			case this._3868:
			case this._5544:
			case _2167._3869 :
			case "ɹ":
			case this._3878:
			case this._3879:
			case this._3881:
			case this._3880:
			case this._3871:
			case this._3820:
				console.assert(0);
			default:
				if (this._5448(_3688))
				console.assert(0);
		}
		return null;
	}
	
	
	static _5545 = _2167._3824 + "ʦ" + _2167._3825 + "ʧ" + _2167._3818 + _2167._3819 + _2167._3885 + _2167._3866 + _2167._3702 + "ʨ";
	static _5546(_1660)
	{
		return this._5545.includes(_1660);
	}
	static _5547(_1660)
	{
		switch (_1660)
		{
			case _2167._3824:
			case "ʦ":
				return "s";
			case _2167._3825:
			case "ʧ":
				return "ʃ";
			case _2167._3818:
			case _2167._3819:
				return _2167._3871;
			case _2167._3885:
			case _2167._3866:
				return "ʂ";
			case _2167._3702:
			case "ʨ":
				return "ɕ";
		}
	}
	static _5548(_1660)
	{
		switch (_1660)
		{
			case _2167._3824:
			case _2167._3825:
			case _2167._3818:
			case _2167._3885:
			case _2167._3702:
				return _2167._3822;
			case "ʦ":
			case "ʧ":
			case _2167._3819:
			case _2167._3866:
			case "ʨ":
				return "t";
		}
	}
	
	
	static _5549 = "ʣ" + "ʤ" + _2167._3865 + _2167._3867 + "ʥ";
	static _5417(_1660)
	{
		return this._5549.includes(_1660);
	}
	static _5550(_1660)
	{
		switch (_1660)
		{
			case "ʣ":
				return "z";
			case "ʤ":
				return "ʒ";
			case _2167._3865:
				return _2167._3820;
			case _2167._3867:
				return "ʐ";
			case "ʥ":
				return "ʑ";
		}
	}
	static _5418(_1660)
	{
		switch (_1660)
		{
			case "ʣ":
			case "ʤ":
			case _2167._3865:
			case _2167._3867:
			case "ʥ":
				return 'd';
		}
	}
	
	
	static _5551 = [{ _3642: 'ə', _3688: _2167._3886 }, { _3642: 'ə', _3688: _2167._3887 }, { _3642: 'i', _3688: _2167._3888 }, { _3642: 'ɯ', _3688: _2167._3889 }, { _3642: 'ɛ', _3688: _2167._3890 }, { _3642: 'a', _3688: _2167._3891 }, { _3642: 'e', _3688: _2167._3892 }, { _3642: 'o', _3688: _2167._3893 }, { _3642: 'u', _3688: _2167._3894 }, { _3642: 'æ', _3688: _2167._3895 }, { _3642: 'ø', _3688: _2167._3896 }, { _3642: 'œ', _3688: _2167._3897 }, { _3642: 'ɔ', _3688: _2167._3898 }, { _3642: 'ɜ', _3688: _2167._3899 }, { _3642: 'ʌ', _3688: _2167._3900 }, { _3642: 'ɒ', _3688: _2167._3901 }, { _3642: 'ɤ', _3688: _2167._3902 }, { _3642: 'ɶ', _3688: _2167._3903 }, { _3642: 'ɑ', _3688: _2167._3904 }];
	static _5552(_3786) { return this._5455(_3786, this._5551, null); }
	static _5553(_3642) { return this._5457(_3642, this._5551); }
	static _5554(_5555) { return this._5458(_5555, this._5551); }
	


	
	static _5556(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._3905;case 'e': return this._3906;case 'ɛ': return this._3907;case 'æ': return this._3908;case 'a': return this._3909;case 'y': return this._3910;case 'ø': return this._3911;case 'œ': return this._3912;case 'ɶ': return this._3913;case 'ɯ': return this._3914;case 'ɤ': return this._3915;case 'ʌ': return this._3916;case 'ɑ': return this._3917;case 'u': return this._3918;case 'o': return this._3919;case 'ɔ': return this._3920;case 'ɒ': return this._3921;case this._3649: return this._3922;case this._3861: return this._3923;case 'ä': return this._3924;case 'ɪ': return this._3925;case 'ɨ': return this._3926;case 'ə': return this._3927;case 'ɜ': return this._3928;case 'ʊ': return this._3929;case 'ɐ': return this._3930;case 'œ': return this._3912;case 'ɵ': return this._3931;
		}
	}
	static _5557(_388)
	{
		if (_388 == 'l')
			return true;
		return [this._3905, this._3906, this._3907, this._3908, this._3909, this._3910, this._3911, this._3912, this._3913, this._3914, this._3915, this._3916, this._3917, this._3918, this._3919, this._3920, this._3921, this._3922, this._3923, this._3924, this._3925, this._3926, this._3927, this._3928, this._3929, this._3930, this._3912, this._3931].includes(_388);
	}
	


	
	static _5558(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._3932;case 'e': return this._3933;case 'ɛ': return this._3934;case 'æ': return this._3935;case 'a': return this._3936;case 'y': return this._3937;case 'ø': return this._3938;case 'œ': return this._3939;case 'ɶ': return this._3940;case 'ɯ': return this._3941;case 'ɤ': return this._3942;case 'ʌ': return this._3943;case 'ɑ': return this._3944;case 'u': return this._3945;case 'o': return this._3946;case 'ɔ': return this._3947;case 'ɒ': return this._3948;case this._3649: return this._3949;case this._3861: return this._3950;case 'ä': return this._3951;case 'ɪ': return this._3952;case 'ɨ': return this._3953;case 'ə': return this._3954;case 'ɜ': return this._3955;case 'ʊ': return this._3956;case 'ɐ': return this._3957;case 'œ': return this._3939;case 'ɵ': return this._3958;
		}
	}
	static _5529(_388)
	{
		if (_388 == 'ɺ')
			return true;
		return [this._3932, this._3933, this._3934, this._3935, this._3936, this._3937, this._3938, this._3939, this._3940, this._3941, this._3942, this._3943, this._3944, this._3945, this._3946, this._3947, this._3948, this._3949, this._3950, this._3951, this._3952, this._3953, this._3954, this._3955, this._3956, this._3957, this._3939, this._3958].includes(_388);
	}
	


	
	static _5559(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._3959;case 'e': return this._3960;case 'ɛ': return this._3961;case 'æ': return this._3962;case 'a': return this._3963;case 'y': return this._3964;case 'ø': return this._3965;case 'œ': return this._3966;case 'ɶ': return this._3967;case 'ɯ': return this._3968;case 'ɤ': return this._3969;case 'ʌ': return this._3970;case 'ɑ': return this._3971;case 'u': return this._3972;case 'o': return this._3973;case 'ɔ': return this._3974;case 'ɒ': return this._3975;case this._3649: return this._3976;case this._3861: return this._3977;case 'ä': return this._3978;case 'ɪ': return this._3979;case 'ɨ': return this._3980;case 'ə': return this._3981;case 'ɜ': return this._3982;case 'ʊ': return this._3983;case 'ɐ': return this._3984;case 'œ': return this._3966;case 'ɵ': return this._3985;
		}
	}
	static _5560(_388)
	{
		if (_388 == 'n')
			return true;
		return [this._3959, this._3960, this._3961, this._3962, this._3963, this._3964, this._3965, this._3966, this._3967, this._3968, this._3969, this._3970, this._3971, this._3972, this._3973, this._3974, this._3975, this._3976, this._3977, this._3978, this._3979, this._3980, this._3981, this._3982, this._3983, this._3984, this._3966, this._3985].includes(_388);
	}
	

	
	static _5561(_388)
	{
		if (_388 == '𝓃')
			return true;
		return [this._3986, this._3987, this._3988, this._3989, this._3990, this._3991, this._3992, this._3993, this._3994, this._3995, this._3996, this._3997, this._3998, this._3999, this._4000, this._4001, this._4002, this._4003, this._4004].includes(_388);
	}
	static _5562(_3786)
	{
		switch (_3786)
		{
			case this._3986: return 'y';case this._3987: return 'ø';case this._3988: return 'œ';case this._3989: return 'ɶ';case this._3990: return 'u';case this._3991: return 'o';case this._3992: return 'ɔ';case this._3993: return 'ɒ';case this._3994: return this._3649;case this._3995: return 'ɵ';case this._3996: return 'ʊ';case this._3997: return 'i';case this._3998: return 'ɨ';case this._3999: return 'ɪ';case this._4000: return 'e';case this._4001: return this._3861;case this._4002: return 'ɛ';case this._4003: return 'æ';case this._4004: return 'a';
		}
    }
	static _5563(_3786)
	{
		switch (_3786)
		{
			case 'y': return this._3986;case 'ø': return this._3987;case 'œ': return this._3988;case 'ɶ': return this._3989;case 'u': return this._3990;case 'o': return this._3991;case 'ɔ': return this._3992;case 'ɒ': return this._3993;case this._3649: return this._3994;case 'ɵ': return this._3995;case 'ʊ': return this._3996;case 'i': return this._3997;case 'ɨ': return this._3998;case 'ɪ': return this._3999;case 'e': return this._4000;case this._3861: return this._4001;case 'ɛ': return this._4002;case 'æ': return this._4003;case 'a': return this._4004;
		}
	}




	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	

	
	static _5564(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4005;case 'e': return this._4006;case 'ɛ': return this._4007;case 'æ': return this._4008;case 'a': return this._4009;case 'y': return this._4010;case 'ø': return this._4011;case 'œ': return this._4012;case 'ɶ': return this._4013;case 'ɯ': return this._4014;case 'ɤ': return this._4015;case 'ʌ': return this._4016;case 'ɑ': return this._4017;case 'u': return this._4018;case 'o': return this._4019;case 'ɔ': return this._4020;case 'ɒ': return this._4021;case this._3649: return this._4022;case this._3861: return this._4023;case 'ä': return this._4024;case 'ɪ': return this._4025;case 'ɨ': return this._4026;case 'ə': return this._4027;case 'ɜ': return this._4028;case 'ʊ': return this._4029;case 'ɐ': return this._4030;case 'œ': return this._4012;case 'ɵ': return this._4031;
		}
		
		
		
		
	}
	static _5565(_388)
	{
		if (_388 == 'm')
			return true;
		return [this._4005, this._4006, this._4007, this._4008, this._4009, this._4010, this._4011, this._4012, this._4013, this._4014, this._4015, this._4016, this._4017, this._4018, this._4019, this._4020, this._4021, this._4022, this._4023, this._4024, this._4025, this._4026, this._4027, this._4028, this._4029, this._4030, this._4012, this._4031].includes(_388);
	}
	
	
	
    
	


	
	static _5566(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4034; case 'e': return this._4035; case 'ɛ': return this._4036; case 'æ': return this._4037; case 'a': return this._4038; case 'y': return this._4039; case 'ø': return this._4040; case 'œ': return this._4041; case 'ɶ': return this._4042; case 'ɯ': return this._4043; case 'ɤ': return this._4044; case 'ʌ': return this._4045; case 'ɑ': return this._4046; case 'u': return this._4047; case 'o': return this._4048; case 'ɔ': return this._4049; case 'ɒ': return this._4050; case this._3649: return this._4051; case this._3861: return this._4052; case 'ä': return this._4053; case 'ɪ': return this._4054; case 'ɨ': return this._4055; case 'ə': return this._4056; case 'ɜ': return this._4057; case 'ʊ': return this._4058; case 'ɐ': return this._4059; case 'ʋ': return this._4060; case 'œ': return this._4041; case 'ɵ': return this._4061; case 'ɫ': return this._4062;
		}
	}
	static _5437(_388)
	{
		return [this._4034, this._4035, this._4036, this._4037, this._4038, this._4039, this._4040, this._4041, this._4042, this._4043, this._4044, this._4045, this._4046, this._4047, this._4048, this._4049, this._4050, this._4051, this._4052, this._4053, this._4054, this._4055, this._4056, this._4057, this._4058, this._4059, this._4060, this._4041, this._4061, this._4062].includes(_388);
	}
	


	
	static _5435(_5567)
	{
		if (_5567 == 'ռ' || _5567 == this._4063 || _5567 == this._4064 || _5567 == this._4065 || _5567 == this._4066 || _5567 == this._4067)
			return true;
    } 
	static _5436(_5567)
	{
		if (_5567 == 'ᵰ' || _5567 == this._4068 || _5567 == this._4069 || _5567 == this._4070 || _5567 == this._4071 || _5567 == this._4072)
			return true;
	} 
	static _5568(_5569)
	{
		let _5570;
		let _5571;
		
		if (_5569 == 'i')
		{
			_5570 = _2167._4063;
			_5571 = _2167._4068;
		}
		else if (_5569 == 'e')
		{
			_5570 = _2167._4064;
			_5571 = _2167._4069;
		}
		else if (_5569 == 'ɛ')
		{
			_5570 = _2167._4065;
			_5571 = _2167._4070;
		}
		else if (_5569 == 'y')
		{
			_5570 = _2167._4066;
			_5571 = _2167._4071;
		}
		else if (_5569 == 'æ' || _5569 == 'ø')
		{
			_5570 = _2167._4067;
			_5571 = _2167._4072;
		}
		else
		{
			
			_5570 = 'ռ';
			_5571 = 'ᵰ';
		}
		return [_5570, _5571];
    }
	static _5572(_5573, _5569, _416)
	{
		let _2282 = new Array();
		let _362 = new _3583();
		_2282.push(_362);
		_362._2291 = _362._2294 = _5569;
		_5574._5575(_2282, _5573, _416);
		return _2282[_2282.length - 1]._2294;
	}
	

	
	static _5576(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4073; case 'e': return this._4074; case 'ɛ': return this._4075; case 'æ': return this._4076; case 'a': return this._4077; case 'y': return this._4078; case 'ø': return this._4079; case 'œ': return this._4080; case 'ɶ': return this._4081; case 'ɯ': return this._4082; case 'ɤ': return this._4083; case 'ʌ': return this._4084; case 'ɑ': return this._4085; case 'u': return this._4086; case 'o': return this._4087; case 'ɔ': return this._4088; case 'ɒ': return this._4089; case this._3649: return this._4090; case this._3861: return this._4091; case 'ä': return this._4092; case 'ɪ': return this._4093; case 'ɨ': return this._4094; case 'ə': return this._4095; case 'ɜ': return this._4096; case 'ʊ': return this._4097; case 'ɐ': return this._4098; case 'ʋ': return this._4099; case 'œ': return this._4080; case 'ɵ': return this._4100;
		}
	}
	static _5577(_3642)
	{
		switch (_3642)
		{
			case this._4073: return 'i'; case this._4074: return 'e'; case this._4075: return 'ɛ'; case this._4076: return 'æ'; case this._4077: return 'a'; case this._4078: return 'y'; case this._4079: return 'ø'; case this._4080: return 'œ'; case this._4081: return 'ɶ'; case this._4082: return 'ɯ'; case this._4083: return 'ɤ'; case this._4084: return 'ʌ'; case this._4085: return 'ɑ'; case this._4086: return 'u'; case this._4087: return 'o'; case this._4088: return 'ɔ'; case this._4089: return 'ɒ'; case this._4090: return this._3649; case this._4091: return this._3861; case this._4092: return 'ä'; case this._4093: return 'ɪ'; case this._4094: return 'ɨ'; case this._4095: return 'ə'; case this._4096: return 'ɜ'; case this._4097: return 'ʊ'; case this._4098: return 'ɐ'; case this._4080: return 'œ'; case this._4100: return 'ɵ';
		}
	}
	static _5578(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4101; case 'e': return this._4102; case 'ɛ': return this._4103; case 'æ': return this._4104; case 'a': return this._4105; case 'y': return this._4106; case 'ø': return this._4107; case 'œ': return this._4108; case 'ɶ': return this._4109; case 'ɯ': return this._4110; case 'ɤ': return this._4111; case 'ʌ': return this._4112; case 'ɑ': return this._4113; case 'u': return this._4114; case 'o': return this._4115; case 'ɔ': return this._4116; case 'ɒ': return this._4117; case this._3649: return this._4118; case this._3861: return this._4119; case 'ä': return this._4120; case 'ɪ': return this._4121; case 'ɨ': return this._4122; case 'ə': return this._4123; case 'ɜ': return this._4124; case 'ʊ': return this._4125; case 'ɐ': return this._4126; case 'ʋ': return this._4127; case 'œ': return this._4108; case 'ɵ': return this._4128;
		}
	}
	static _5579(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4129; case 'e': return this._4130; case 'ɛ': return this._4131; case 'æ': return this._4132; case 'a': return this._4133; case 'y': return this._4134; case 'ø': return this._4135; case 'œ': return this._4136; case 'ɶ': return this._4137; case 'ɯ': return this._4138; case 'ɤ': return this._4139; case 'ʌ': return this._4140; case 'ɑ': return this._4141; case 'u': return this._4142; case 'o': return this._4143; case 'ɔ': return this._4144; case 'ɒ': return this._4145; case this._3649: return this._4146; case this._3861: return this._4147; case 'ä': return this._4148; case 'ɪ': return this._4149; case 'ɨ': return this._4150; case 'ə': return this._4151; case 'ɜ': return this._4152; case 'ʊ': return this._4153; case 'ɐ': return this._4154; case 'ʋ': return this._4155; case 'œ': return this._4136; case 'ɵ': return this._4156;
		}
	}
	static _5580(_3642)
	{
		switch (_3642)
		{
			case this._4129: return 'i'; case this._4130: return 'e'; case this._4131: return 'ɛ'; case this._4132: return 'æ'; case this._4133: return 'a'; case this._4134: return 'y'; case this._4135: return 'ø'; case this._4136: return 'œ'; case this._4137: return 'ɶ'; case this._4138: return 'ɯ'; case this._4139: return 'ɤ'; case this._4140: return 'ʌ'; case this._4141: return 'ɑ'; case this._4142: return 'u'; case this._4143: return 'o'; case this._4144: return 'ɔ'; case this._4145: return 'ɒ'; case this._4146: return this._3649; case this._4147: return this._3861; case this._4148: return 'ä'; case this._4149: return 'ɪ'; case this._4150: return 'ɨ'; case this._4151: return 'ə'; case this._4152: return 'ɜ'; case this._4153: return 'ʊ'; case this._4154: return 'ɐ'; case this._4155: return 'ʋ'; case this._4136: return 'œ'; case this._4156: return 'ɵ';
		}
	}
	static _5581(_388)
	{
		return [this._4073, this._4074, this._4075, this._4076, this._4077, this._4078, this._4079, this._4080, this._4081, this._4082, this._4083, this._4084, this._4085, this._4086, this._4087, this._4088, this._4089, this._4090, this._4091, this._4092, this._4093, this._4094, this._4095, this._4096, this._4097, this._4098, this._4099, this._4080, this._4100].includes(_388);
	}
	static _5582(_388)
	{
		return [this._4101, this._4102, this._4103, this._4104, this._4105, this._4106, this._4107, this._4108, this._4109, this._4110, this._4111, this._4112, this._4113, this._4114, this._4115, this._4116, this._4117, this._4118, this._4119, this._4120, this._4121, this._4122, this._4123, this._4124, this._4125, this._4126, this._4127, this._4108, this._4128].includes(_388);
	}
	static _5583(_388)
	{
		return [this._4129, this._4130, this._4131, this._4132, this._4133, this._4134, this._4135, this._4136, this._4137, this._4138, this._4139, this._4140, this._4141, this._4142, this._4143, this._4144, this._4145, this._4146, this._4147, this._4148, this._4149, this._4150, this._4151, this._4152, this._4153, this._4154, this._4155, this._4136, this._4156].includes(_388);
	}



	static _5584(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4157; case 'e': return this._4158; case 'ɛ': return this._4159; case 'æ': return this._4160; case 'a': return this._4161; case 'y': return this._4162; case 'ø': return this._4163; case 'œ': return this._4164; case 'ɶ': return this._4165; case 'ɯ': return this._4166; case 'ɤ': return this._4167; case 'ʌ': return this._4168; case 'ɑ': return this._4169; case 'u': return this._4170; case 'o': return this._4171; case 'ɔ': return this._4172; case 'ɒ': return this._4173; case this._3649: return this._4174; case this._3861: return this._4175; case 'ä': return this._4176; case 'ɪ': return this._4177; case 'ɨ': return this._4178; case 'ə': return this._4179; case 'ɜ': return this._4180; case 'ʊ': return this._4181; case 'ɐ': return this._4182; case 'œ': return this._4164; case 'ɵ': return this._4183;
		}
	}
	static _5585(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4184; case 'e': return this._4185; case 'ɛ': return this._4186; case 'æ': return this._4187; case 'a': return this._4188; case 'y': return this._4189; case 'ø': return this._4190; case 'œ': return this._4191; case 'ɶ': return this._4192; case 'ɯ': return this._4193; case 'ɤ': return this._4194; case 'ʌ': return this._4195; case 'ɑ': return this._4196; case 'u': return this._4197; case 'o': return this._4198; case 'ɔ': return this._4199; case 'ɒ': return this._4200; case this._3649: return this._4201; case this._3861: return this._4202; case 'ä': return this._4203; case 'ɪ': return this._4204; case 'ɨ': return this._4205; case 'ə': return this._4206; case 'ɜ': return this._4207; case 'ʊ': return this._4208; case 'ɐ': return this._4209; case 'œ': return this._4191; case 'ɵ': return this._4210;
		}
	}
	static _5586(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4211; case 'e': return this._4212; case 'ɛ': return this._4213; case 'æ': return this._4214; case 'a': return this._4215; case 'y': return this._4216; case 'ø': return this._4217; case 'œ': return this._4218; case 'ɶ': return this._4219; case 'ɯ': return this._4220; case 'ɤ': return this._4221; case 'ʌ': return this._4222; case 'ɑ': return this._4223; case 'u': return this._4224; case 'o': return this._4225; case 'ɔ': return this._4226; case 'ɒ': return this._4227; case this._3649: return this._4228; case this._3861: return this._4229; case 'ä': return this._4230; case 'ɪ': return this._4231; case 'ɨ': return this._4232; case 'ə': return this._4233; case 'ɜ': return this._4234; case 'ʊ': return this._4235; case 'ɐ': return this._4236; case 'œ': return this._4218; case 'ɵ': return this._4237;
		}
	}
	static _5587(_3642)
	{
		switch (_3642)
		{
			case this._4211: return 'i'; case this._4212: return 'e'; case this._4213: return 'ɛ'; case this._4214: return 'æ'; case this._4215: return 'a'; case this._4216: return 'y'; case this._4217: return 'ø'; case this._4218: return 'œ'; case this._4219: return 'ɶ'; case this._4220: return 'ɯ'; case this._4221: return 'ɤ'; case this._4222: return 'ʌ'; case this._4223: return 'ɑ'; case this._4224: return 'u'; case this._4225: return 'o'; case this._4226: return 'ɔ'; case this._4227: return 'ɒ'; case this._4228: return this._3649; case this._4229: return this._3861; case this._4230: return 'ä'; case this._4231: return 'ɪ'; case this._4232: return 'ɨ'; case this._4233: return 'ə'; case this._4234: return 'ɜ'; case this._4235: return 'ʊ'; case this._4236: return 'ɐ'; case this._4218: return 'œ'; case this._4237: return 'ɵ';
		}
	}
	static _5588(_388)
	{
		return [this._4157, this._4158, this._4159, this._4160, this._4161, this._4162, this._4163, this._4164, this._4165, this._4166, this._4167, this._4168, this._4169, this._4170, this._4171, this._4172, this._4173, this._4174, this._4175, this._4176, this._4177, this._4178, this._4179, this._4180, this._4181, this._4182, this._4164, this._4183].includes(_388);
	}
	static _5589(_388)
	{
		return [this._4184, this._4185, this._4186, this._4187, this._4188, this._4189, this._4190, this._4191, this._4192, this._4193, this._4194, this._4195, this._4196, this._4197, this._4198, this._4199, this._4200, this._4201, this._4202, this._4203, this._4204, this._4205, this._4206, this._4207, this._4208, this._4209, this._4191, this._4210].includes(_388);
	}
	static _5590(_388)
	{
		return [this._4211, this._4212, this._4213, this._4214, this._4215, this._4216, this._4217, this._4218, this._4219, this._4220, this._4221, this._4222, this._4223, this._4224, this._4225, this._4226, this._4227, this._4228, this._4229, this._4230, this._4231, this._4232, this._4233, this._4234, this._4235, this._4236, this._4218, this._4237].includes(_388);
	}


	static _5591(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4238; case 'e': return this._4239; case 'ɛ': return this._4240; case 'æ': return this._4241; case 'a': return this._4242; case 'y': return this._4243; case 'ø': return this._4244; case 'œ': return this._4245; case 'ɶ': return this._4246; case 'ɯ': return this._4247; case 'ɤ': return this._4248; case 'ʌ': return this._4249; case 'ɑ': return this._4250; case 'u': return this._4251; case 'o': return this._4252; case 'ɔ': return this._4253; case 'ɒ': return this._4254; case this._3649: return this._4255; case this._3861: return this._4256; case 'ä': return this._4257; case 'ɪ': return this._4258; case 'ɨ': return this._4259; case 'ə': return this._4260; case 'ɜ': return this._4261; case 'ʊ': return this._4262; case 'ɐ': return this._4263; case 'œ': return this._4245; case 'ɵ': return this._4264;
		}
	}
	static _5592(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4265; case 'e': return this._4266; case 'ɛ': return this._4267; case 'æ': return this._4268; case 'a': return this._4269; case 'y': return this._4270; case 'ø': return this._4271; case 'œ': return this._4272; case 'ɶ': return this._4273; case 'ɯ': return this._4274; case 'ɤ': return this._4275; case 'ʌ': return this._4276; case 'ɑ': return this._4277; case 'u': return this._4278; case 'o': return this._4279; case 'ɔ': return this._4280; case 'ɒ': return this._4281; case this._3649: return this._4282; case this._3861: return this._4283; case 'ä': return this._4284; case 'ɪ': return this._4285; case 'ɨ': return this._4286; case 'ə': return this._4287; case 'ɜ': return this._4288; case 'ʊ': return this._4289; case 'ɐ': return this._4290; case 'œ': return this._4272; case 'ɵ': return this._4291;
		}
	}
	static _5593(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4292; case 'e': return this._4293; case 'ɛ': return this._4294; case 'æ': return this._4295; case 'a': return this._4296; case 'y': return this._4297; case 'ø': return this._4298; case 'œ': return this._4299; case 'ɶ': return this._4300; case 'ɯ': return this._4301; case 'ɤ': return this._4302; case 'ʌ': return this._4303; case 'ɑ': return this._4304; case 'u': return this._4305; case 'o': return this._4306; case 'ɔ': return this._4307; case 'ɒ': return this._4308; case this._3649: return this._4309; case this._3861: return this._4310; case 'ä': return this._4311; case 'ɪ': return this._4312; case 'ɨ': return this._4313; case 'ə': return this._4314; case 'ɜ': return this._4315; case 'ʊ': return this._4316; case 'ɐ': return this._4317; case 'œ': return this._4299; case 'ɵ': return this._4318;
		}
	}
	static _5594(_3642)
	{
		switch (_3642)
		{
			case this._4292: return 'i'; case this._4293: return 'e'; case this._4294: return 'ɛ'; case this._4295: return 'æ'; case this._4296: return 'a'; case this._4297: return 'y'; case this._4298: return 'ø'; case this._4299: return 'œ'; case this._4300: return 'ɶ'; case this._4301: return 'ɯ'; case this._4302: return 'ɤ'; case this._4303: return 'ʌ'; case this._4304: return 'ɑ'; case this._4305: return 'u'; case this._4306: return 'o'; case this._4307: return 'ɔ'; case this._4308: return 'ɒ'; case this._4309: return this._3649; case this._4310: return this._3861; case this._4311: return 'ä'; case this._4312: return 'ɪ'; case this._4313: return 'ɨ'; case this._4314: return 'ə'; case this._4315: return 'ɜ'; case this._4316: return 'ʊ'; case this._4317: return 'ɐ'; case this._4299: return 'œ'; case this._4318: return 'ɵ';
		}
	}
	static _5595(_388)
	{
		return [this._4238, this._4239, this._4240, this._4241, this._4242, this._4243, this._4244, this._4245, this._4246, this._4247, this._4248, this._4249, this._4250, this._4251, this._4252, this._4253, this._4254, this._4255, this._4256, this._4257, this._4258, this._4259, this._4260, this._4261, this._4262, this._4263, this._4245, this._4264].includes(_388);
	}
	static _5596(_388)
	{
		return [this._4265, this._4266, this._4267, this._4268, this._4269, this._4270, this._4271, this._4272, this._4273, this._4274, this._4275, this._4276, this._4277, this._4278, this._4279, this._4280, this._4281, this._4282, this._4283, this._4284, this._4285, this._4286, this._4287, this._4288, this._4289, this._4290, this._4272, this._4291].includes(_388);
	}
	static _5597(_388)
	{
		return [this._4292, this._4293, this._4294, this._4295, this._4296, this._4297, this._4298, this._4299, this._4300, this._4301, this._4302, this._4303, this._4304, this._4305, this._4306, this._4307, this._4308, this._4309, this._4310, this._4311, this._4312, this._4313, this._4314, this._4315, this._4316, this._4317, this._4299, this._4318].includes(_388);
	}



	static _5598(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4840; case 'e': return this._4841; case 'ɛ': return this._4842; case 'æ': return this._4843; case 'a': return this._4844; case 'y': return this._4845; case 'ø': return this._4846; case 'œ': return this._4847; case 'ɶ': return this._4848; case 'ɯ': return this._4849; case 'ɤ': return this._4850; case 'ʌ': return this._4851; case 'ɑ': return this._4852; case 'u': return this._4853; case 'o': return this._4854; case 'ɔ': return this._4855; case 'ɒ': return this._4856; case this._3649: return this._4857; case this._3861: return this._4858; case 'ä': return this._4859; case 'ɪ': return this._4860; case 'ɨ': return this._4861; case 'ə': return this._4862; case 'ɜ': return this._4863; case 'ʊ': return this._4864; case 'ɐ': return this._4865; case 'œ': return this._4847; case 'ɵ': return this._4866;
		}
	}
	static _5599(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4867; case 'e': return this._4868; case 'ɛ': return this._4869; case 'æ': return this._4870; case 'a': return this._4871; case 'y': return this._4872; case 'ø': return this._4873; case 'œ': return this._4874; case 'ɶ': return this._4875; case 'ɯ': return this._4876; case 'ɤ': return this._4877; case 'ʌ': return this._4878; case 'ɑ': return this._4879; case 'u': return this._4880; case 'o': return this._4881; case 'ɔ': return this._4882; case 'ɒ': return this._4883; case this._3649: return this._4884; case this._3861: return this._4885; case 'ä': return this._4886; case 'ɪ': return this._4887; case 'ɨ': return this._4888; case 'ə': return this._4889; case 'ɜ': return this._4890; case 'ʊ': return this._4891; case 'ɐ': return this._4892; case 'œ': return this._4874; case 'ɵ': return this._4893;
		}
	}
	static _5600(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4894; case 'e': return this._4895; case 'ɛ': return this._4896; case 'æ': return this._4897; case 'a': return this._4898; case 'y': return this._4899; case 'ø': return this._4900; case 'œ': return this._4901; case 'ɶ': return this._4902; case 'ɯ': return this._4903; case 'ɤ': return this._4904; case 'ʌ': return this._4905; case 'ɑ': return this._4906; case 'u': return this._4907; case 'o': return this._4908; case 'ɔ': return this._4909; case 'ɒ': return this._4910; case this._3649: return this._4911; case this._3861: return this._4912; case 'ä': return this._4913; case 'ɪ': return this._4914; case 'ɨ': return this._4915; case 'ə': return this._4916; case 'ɜ': return this._4917; case 'ʊ': return this._4918; case 'ɐ': return this._4919; case 'œ': return this._4901; case 'ɵ': return this._4920;
		}
	}
	static _5601(_3642)
	{
		switch (_3642)
		{
			case this._4894: return 'i'; case this._4895: return 'e'; case this._4896: return 'ɛ'; case this._4897: return 'æ'; case this._4898: return 'a'; case this._4899: return 'y'; case this._4900: return 'ø'; case this._4901: return 'œ'; case this._4902: return 'ɶ'; case this._4903: return 'ɯ'; case this._4904: return 'ɤ'; case this._4905: return 'ʌ'; case this._4906: return 'ɑ'; case this._4907: return 'u'; case this._4908: return 'o'; case this._4909: return 'ɔ'; case this._4910: return 'ɒ'; case this._4911: return this._3649; case this._4912: return this._3861; case this._4913: return 'ä'; case this._4914: return 'ɪ'; case this._4915: return 'ɨ'; case this._4916: return 'ə'; case this._4917: return 'ɜ'; case this._4918: return 'ʊ'; case this._4919: return 'ɐ'; case this._4901: return 'œ'; case this._4920: return 'ɵ';
		}
	}
	static _5602(_388)
	{
		return [this._4840, this._4841, this._4842, this._4843, this._4844, this._4845, this._4846, this._4847, this._4848, this._4849, this._4850, this._4851, this._4852, this._4853, this._4854, this._4855, this._4856, this._4857, this._4858, this._4859, this._4860, this._4861, this._4862, this._4863, this._4864, this._4865, this._4847, this._4866].includes(_388);
	}
	static _5603(_388)
	{
		return [this._4867, this._4868, this._4869, this._4870, this._4871, this._4872, this._4873, this._4874, this._4875, this._4876, this._4877, this._4878, this._4879, this._4880, this._4881, this._4882, this._4883, this._4884, this._4885, this._4886, this._4887, this._4888, this._4889, this._4890, this._4891, this._4892, this._4874, this._4893].includes(_388);
	}
	static _5604(_388)
	{
		return [this._4894, this._4895, this._4896, this._4897, this._4898, this._4899, this._4900, this._4901, this._4902, this._4903, this._4904, this._4905, this._4906, this._4907, this._4908, this._4909, this._4910, this._4911, this._4912, this._4913, this._4914, this._4915, this._4916, this._4917, this._4918, this._4919, this._4901, this._4920].includes(_388);
	}




	static _5605(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4921; case 'e': return this._4922; case 'ɛ': return this._4923; case 'æ': return this._4924; case 'a': return this._4925; case 'y': return this._4926; case 'ø': return this._4927; case 'œ': return this._4928; case 'ɶ': return this._4929; case 'ɯ': return this._4930; case 'ɤ': return this._4931; case 'ʌ': return this._4932; case 'ɑ': return this._4933; case 'u': return this._4934; case 'o': return this._4935; case 'ɔ': return this._4936; case 'ɒ': return this._4937; case this._3649: return this._4938; case this._3861: return this._4939; case 'ä': return this._4940; case 'ɪ': return this._4943; case 'ɨ': return this._4944; case 'ə': return this._4942; case 'ɜ': return this._4941; case 'ʊ': return this._4945; case 'ɐ': return this._4946; case 'œ': return this._4928; case 'ɵ': return this._4947;
		}
	}
	static _5606(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4948; case 'e': return this._4949; case 'ɛ': return this._4950; case 'æ': return this._4951; case 'a': return this._4952; case 'y': return this._4953; case 'ø': return this._4954; case 'œ': return this._4955; case 'ɶ': return this._4956; case 'ɯ': return this._4957; case 'ɤ': return this._4958; case 'ʌ': return this._4959; case 'ɑ': return this._4960; case 'u': return this._4961; case 'o': return this._4962; case 'ɔ': return this._4963; case 'ɒ': return this._4964; case this._3649: return this._4965; case this._3861: return this._4966; case 'ä': return this._4967; case 'ɪ': return this._4970; case 'ɨ': return this._4971; case 'ə': return this._4969; case 'ɜ': return this._4968; case 'ʊ': return this._4972; case 'ɐ': return this._4973; case 'œ': return this._4955; case 'ɵ': return this._4974;
		}
	}
	static _5607(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4975; case 'e': return this._4976; case 'ɛ': return this._4977; case 'æ': return this._4978; case 'a': return this._4979; case 'y': return this._4980; case 'ø': return this._4981; case 'œ': return this._4982; case 'ɶ': return this._4983; case 'ɯ': return this._4984; case 'ɤ': return this._4985; case 'ʌ': return this._4986; case 'ɑ': return this._4987; case 'u': return this._4988; case 'o': return this._4989; case 'ɔ': return this._4990; case 'ɒ': return this._4991; case this._3649: return this._4992; case this._3861: return this._4993; case 'ä': return this._4994; case 'ɪ': return this._4997; case 'ɨ': return this._4998; case 'ə': return this._4996; case 'ɜ': return this._4995; case 'ʊ': return this._4999; case 'ɐ': return this._5000; case 'œ': return this._4982; case 'ɵ': return this._5001;
		}
	}
	static _5608(_3642)
	{
		switch (_3642)
		{
			case this._4975: return 'i'; case this._4976: return 'e'; case this._4977: return 'ɛ'; case this._4978: return 'æ'; case this._4979: return 'a'; case this._4980: return 'y'; case this._4981: return 'ø'; case this._4982: return 'œ'; case this._4983: return 'ɶ'; case this._4984: return 'ɯ'; case this._4985: return 'ɤ'; case this._4986: return 'ʌ'; case this._4987: return 'ɑ'; case this._4988: return 'u'; case this._4989: return 'o'; case this._4990: return 'ɔ'; case this._4991: return 'ɒ'; case this._4992: return this._3649; case this._4993: return this._3861; case this._4994: return 'ä'; case this._4997: return 'ɪ'; case this._4998: return 'ɨ'; case this._4996: return 'ə'; case this._4995: return 'ɜ'; case this._4999: return 'ʊ'; case this._5000: return 'ɐ'; case this._4982: return 'œ'; case this._5001: return 'ɵ';
		}
	}
	static _5609(_388)
	{
		return [this._4921, this._4922, this._4923, this._4924, this._4925, this._4926, this._4927, this._4928, this._4929, this._4930, this._4931, this._4932, this._4933, this._4934, this._4935, this._4936, this._4937, this._4938, this._4939, this._4940, this._4943, this._4944, this._4942, this._4941, this._4945, this._4946, this._4928, this._4947].includes(_388);
	}
	static _5610(_388)
	{
		return [this._4948, this._4949, this._4950, this._4951, this._4952, this._4953, this._4954, this._4955, this._4956, this._4957, this._4958, this._4959, this._4960, this._4961, this._4962, this._4963, this._4964, this._4965, this._4966, this._4967, this._4970, this._4971, this._4969, this._4968, this._4972, this._4973, this._4955, this._4974].includes(_388);
	}
	static _5611(_388)
	{
		return [this._4975, this._4976, this._4977, this._4978, this._4979, this._4980, this._4981, this._4982, this._4983, this._4984, this._4985, this._4986, this._4987, this._4988, this._4989, this._4990, this._4991, this._4992, this._4993, this._4994, this._4997, this._4998, this._4996, this._4995, this._4999, this._5000, this._4982, this._5001].includes(_388);
	}

	static _5612(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5002; case 'e': return this._5003; case 'ɛ': return this._5004; case 'æ': return this._5005; case 'a': return this._5006; case 'y': return this._5007; case 'ø': return this._5008; case 'œ': return this._5009; case 'ɶ': return this._5010; case 'ɯ': return this._5011; case 'ɤ': return this._5012; case 'ʌ': return this._5013; case 'ɑ': return this._5014; case 'u': return this._5015; case 'o': return this._5016; case 'ɔ': return this._5017; case 'ɒ': return this._5018; case this._3649: return this._5019; case this._3861: return this._5020; case 'ä': return this._5021; case 'ɪ': return this._5022; case 'ɨ': return this._5023; case 'ə': return this._5024; case 'ɜ': return this._5025; case 'ʊ': return this._5026; case 'ɐ': return this._5027; case 'œ': return this._5009; case 'ɵ': return this._5028;
		}
	}
	static _5613(_3642)
	{
		switch (_3642)
		{
			case this._5002: return 'i'; case this._5003: return 'e'; case this._5004: return 'ɛ'; case this._5005: return 'æ'; case this._5006: return 'a'; case this._5007: return 'y'; case this._5008: return 'ø'; case this._5009: return 'œ'; case this._5010: return 'ɶ'; case this._5011: return 'ɯ'; case this._5012: return 'ɤ'; case this._5013: return 'ʌ'; case this._5014: return 'ɑ'; case this._5015: return 'u'; case this._5016: return 'o'; case this._5017: return 'ɔ'; case this._5018: return 'ɒ'; case this._5019: return this._3649; case this._5020: return this._3861; case this._5021: return 'ä'; case this._5022: return 'ɪ'; case this._5023: return 'ɨ'; case this._5024: return 'ə'; case this._5025: return 'ɜ'; case this._5026: return 'ʊ'; case this._5027: return 'ɐ'; case this._5009: return 'œ'; case this._5028: return 'ɵ';
		}
	}
	static _5530(_388)
	{
		return [this._5002, this._5003, this._5004, this._5005, this._5006, this._5007, this._5008, this._5009, this._5010, this._5011, this._5012, this._5013, this._5014, this._5015, this._5016, this._5017, this._5018, this._5019, this._5020, this._5021, this._5022, this._5023, this._5024, this._5025, this._5026, this._5027, this._5009, this._5028].includes(_388);
	}
	static _5614(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5029; case 'e': return this._5030; case 'ɛ': return this._5031; case 'æ': return this._5032; case 'a': return this._5033; case 'y': return this._5034; case 'ø': return this._5035; case 'œ': return this._5036; case 'ɶ': return this._5037; case 'ɯ': return this._5038; case 'ɤ': return this._5039; case 'ʌ': return this._5040; case 'ɑ': return this._5041; case 'u': return this._5042; case 'o': return this._5043; case 'ɔ': return this._5044; case 'ɒ': return this._5045; case this._3649: return this._5046; case this._3861: return this._5047; case 'ä': return this._5048; case 'ɪ': return this._5049; case 'ɨ': return this._5050; case 'ə': return this._5051; case 'ɜ': return this._5052; case 'ʊ': return this._5053; case 'ɐ': return this._5054; case 'œ': return this._5036; case 'ɵ': return this._5055;
		}
	}
	static _5615(_3642)
	{
		switch (_3642)
		{
			case this._5029: return 'i'; case this._5030: return 'e'; case this._5031: return 'ɛ'; case this._5032: return 'æ'; case this._5033: return 'a'; case this._5034: return 'y'; case this._5035: return 'ø'; case this._5036: return 'œ'; case this._5037: return 'ɶ'; case this._5038: return 'ɯ'; case this._5039: return 'ɤ'; case this._5040: return 'ʌ'; case this._5041: return 'ɑ'; case this._5042: return 'u'; case this._5043: return 'o'; case this._5044: return 'ɔ'; case this._5045: return 'ɒ'; case this._5046: return this._3649; case this._5047: return this._3861; case this._5048: return 'ä'; case this._5049: return 'ɪ'; case this._5050: return 'ɨ'; case this._5051: return 'ə'; case this._5052: return 'ɜ'; case this._5053: return 'ʊ'; case this._5054: return 'ɐ'; case this._5036: return 'œ'; case this._5055: return 'ɵ';
		}
	}
	static _5616(_388)
	{
		return [this._5029, this._5030, this._5031, this._5032, this._5033, this._5034, this._5035, this._5036, this._5037, this._5038, this._5039, this._5040, this._5041, this._5042, this._5043, this._5044, this._5045, this._5046, this._5047, this._5048, this._5049, this._5050, this._5051, this._5052, this._5053, this._5054, this._5036, this._5055].includes(_388);
	}

	static _5617(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5056; case 'e': return this._5057; case 'ɛ': return this._5058; case 'æ': return this._5059; case 'a': return this._5060; case 'y': return this._5061; case 'ø': return this._5062; case 'œ': return this._5063; case 'ɶ': return this._5064; case 'ɯ': return this._5065; case 'ɤ': return this._5066; case 'ʌ': return this._5067; case 'ɑ': return this._5068; case 'u': return this._5069; case 'o': return this._5070; case 'ɔ': return this._5071; case 'ɒ': return this._5072; case this._3649: return this._5073; case this._3861: return this._5074; case 'ä': return this._5075; case 'ɪ': return this._5076; case 'ɨ': return this._5077; case 'ə': return this._5078; case 'ɜ': return this._5079; case 'ʊ': return this._5080; case 'ɐ': return this._5081; case 'œ': return this._5063; case 'ɵ': return this._5082;
		}
	}
	static _5618(_3642)
	{
		switch (_3642)
		{
			case this._5056: return 'i'; case this._5057: return 'e'; case this._5058: return 'ɛ'; case this._5059: return 'æ'; case this._5060: return 'a'; case this._5061: return 'y'; case this._5062: return 'ø'; case this._5063: return 'œ'; case this._5064: return 'ɶ'; case this._5065: return 'ɯ'; case this._5066: return 'ɤ'; case this._5067: return 'ʌ'; case this._5068: return 'ɑ'; case this._5069: return 'u'; case this._5070: return 'o'; case this._5071: return 'ɔ'; case this._5072: return 'ɒ'; case this._5073: return this._3649; case this._5074: return this._3861; case this._5075: return 'ä'; case this._5076: return 'ɪ'; case this._5077: return 'ɨ'; case this._5078: return 'ə'; case this._5079: return 'ɜ'; case this._5080: return 'ʊ'; case this._5081: return 'ɐ'; case this._5063: return 'œ'; case this._5082: return 'ɵ';
		}
	}
	static _5448(_388)
	{
		return [this._5056, this._5057, this._5058, this._5059, this._5060, this._5061, this._5062, this._5063, this._5064, this._5065, this._5066, this._5067, this._5068, this._5069, this._5070, this._5071, this._5072, this._5073, this._5074, this._5075, this._5076, this._5077, this._5078, this._5079, this._5080, this._5081, this._5063, this._5082].includes(_388);
	}


	static _5619(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5083; case 'e': return this._5084; case 'ɛ': return this._5085; case 'æ': return this._5086; case 'a': return this._5087; case 'y': return this._5088; case 'ø': return this._5089; case 'œ': return this._5090; case 'ɶ': return this._5091; case 'ɯ': return this._5092; case 'ɤ': return this._5093; case 'ʌ': return this._5094; case 'ɑ': return this._5095; case 'u': return this._5096; case 'o': return this._5097; case 'ɔ': return this._5098; case 'ɒ': return this._5099; case this._3649: return this._5100; case this._3861: return this._5101; case 'ä': return this._5102; case 'ɪ': return this._5103; case 'ɨ': return this._5104; case 'ə': return this._5105; case 'ɜ': return this._5106; case 'ʊ': return this._5107; case 'ɐ': return this._5108; case 'œ': return this._5090; case 'ɵ': return this._5109;
		}
	}
	static _5620(_3642)
	{
		switch (_3642)
		{
			case this._5083: return 'i'; case this._5084: return 'e'; case this._5085: return 'ɛ'; case this._5086: return 'æ'; case this._5087: return 'a'; case this._5088: return 'y'; case this._5089: return 'ø'; case this._5090: return 'œ'; case this._5091: return 'ɶ'; case this._5092: return 'ɯ'; case this._5093: return 'ɤ'; case this._5094: return 'ʌ'; case this._5095: return 'ɑ'; case this._5096: return 'u'; case this._5097: return 'o'; case this._5098: return 'ɔ'; case this._5099: return 'ɒ'; case this._5100: return this._3649; case this._5101: return this._3861; case this._5102: return 'ä'; case this._5103: return 'ɪ'; case this._5104: return 'ɨ'; case this._5105: return 'ə'; case this._5106: return 'ɜ'; case this._5107: return 'ʊ'; case this._5108: return 'ɐ'; case this._5090: return 'œ'; case this._5109: return 'ɵ';
		}
	}
	static _5449(_388)
	{
		return [this._5083, this._5084, this._5085, this._5086, this._5087, this._5088, this._5089, this._5090, this._5091, this._5092, this._5093, this._5094, this._5095, this._5096, this._5097, this._5098, this._5099, this._5100, this._5101, this._5102, this._5103, this._5104, this._5105, this._5106, this._5107, this._5108, this._5090, this._5109].includes(_388);
	}


	static _5621(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5110; case 'e': return this._5111; case 'ɛ': return this._5112; case 'æ': return this._5113; case 'a': return this._5114; case 'y': return this._5115; case 'ø': return this._5116; case 'œ': return this._5117; case 'ɶ': return this._5118; case 'ɯ': return this._5119; case 'ɤ': return this._5120; case 'ʌ': return this._5121; case 'ɑ': return this._5122; case 'u': return this._5123; case 'o': return this._5124; case 'ɔ': return this._5125; case 'ɒ': return this._5126; case this._3649: return this._5127; case this._3861: return this._5128; case 'ä': return this._5129; case 'ɿ': return this._5130; case 'zʷ': return this._5131; case 'ɪ': return this._5132; case 'ɨ': return this._5133; case 'ə': return this._5134; case 'ɜ': return this._5135; case 'ʊ': return this._5136; case 'ɐ': return this._5137; case 'œ': return this._5117; case 'ɵ': return this._5138;
		}
	}
	static _5622(_3642)
	{
		switch (_3642)
		{
			case this._5110: return 'i'; case this._5111: return 'e'; case this._5112: return 'ɛ'; case this._5113: return 'æ'; case this._5114: return 'a'; case this._5115: return 'y'; case this._5116: return 'ø'; case this._5117: return 'œ'; case this._5118: return 'ɶ'; case this._5119: return 'ɯ'; case this._5120: return 'ɤ'; case this._5121: return 'ʌ'; case this._5122: return 'ɑ'; case this._5123: return 'u'; case this._5124: return 'o'; case this._5125: return 'ɔ'; case this._5126: return 'ɒ'; case this._5127: return this._3649; case this._5128: return this._3861; case this._5129: return 'ä'; case this._5130: return 'ɿ'; case this._5131: return 'zʷ'; case this._5132: return 'ɪ'; case this._5133: return 'ɨ'; case this._5134: return 'ə'; case this._5135: return 'ɜ'; case this._5136: return 'ʊ'; case this._5137: return 'ɐ'; case this._5117: return 'œ'; case this._5138: return 'ɵ';
		}
	}
	static _5623(_388)
	{
		return [this._5110, this._5111, this._5112, this._5113, this._5114, this._5115, this._5116, this._5117, this._5118, this._5119, this._5120, this._5121, this._5122, this._5123, this._5124, this._5125, this._5126, this._5127, this._5128, this._5129, this._5130, this._5131, this._5132, this._5133, this._5134, this._5135, this._5136, this._5137, this._5117, this._5138].includes(_388);
	}

	static _5624(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5139; case 'e': return this._5140; case 'ɛ': return this._5141; case 'æ': return this._5142; case 'a': return this._5143; case 'y': return this._5144; case 'ø': return this._5145; case 'œ': return this._5146; case 'ɶ': return this._5147; case 'ɯ': return this._5148; case 'ɤ': return this._5149; case 'ʌ': return this._5150; case 'ɑ': return this._5151; case 'u': return this._5152; case 'o': return this._5153; case 'ɔ': return this._5154; case 'ɒ': return this._5155; case this._3649: return this._5156; case this._3861: return this._5157; case 'ä': return this._5158; case 'ɿ': return this._5159; case 'zʷ': return this._5160; case 'ɪ': return this._5161; case 'ɨ': return this._5162; case 'ə': return this._5163; case 'ɜ': return this._5164; case 'ʊ': return this._5165; case 'ɐ': return this._5166; case 'œ': return this._5146; case 'ɵ': return this._5167;
		}
	}
	static _5625(_3642)
	{
		switch (_3642)
		{
			case this._5139: return 'i'; case this._5140: return 'e'; case this._5141: return 'ɛ'; case this._5142: return 'æ'; case this._5143: return 'a'; case this._5144: return 'y'; case this._5145: return 'ø'; case this._5146: return 'œ'; case this._5147: return 'ɶ'; case this._5148: return 'ɯ'; case this._5149: return 'ɤ'; case this._5150: return 'ʌ'; case this._5151: return 'ɑ'; case this._5152: return 'u'; case this._5153: return 'o'; case this._5154: return 'ɔ'; case this._5155: return 'ɒ'; case this._5156: return this._3649; case this._5157: return this._3861; case this._5158: return 'ä'; case this._5159: return 'ɿ'; case this._5160: return 'zʷ'; case this._5161: return 'ɪ'; case this._5162: return 'ɨ'; case this._5163: return 'ə'; case this._5164: return 'ɜ'; case this._5165: return 'ʊ'; case this._5166: return 'ɐ'; case this._5146: return 'œ'; case this._5167: return 'ɵ';
		}
	}
	static _5626(_388)
	{
		return [this._5139, this._5140, this._5141, this._5142, this._5143, this._5144, this._5145, this._5146, this._5147, this._5148, this._5149, this._5150, this._5151, this._5152, this._5153, this._5154, this._5155, this._5156, this._5157, this._5158, this._5159, this._5160, this._5161, this._5162, this._5163, this._5164, this._5165, this._5166, this._5146, this._5167].includes(_388);
	}


	static _5627(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5168; case 'e': return this._5169; case 'ɛ': return this._5170; case 'æ': return this._5171; case 'a': return this._5172; case 'y': return this._5173; case 'ø': return this._5174; case 'œ': return this._5175; case 'ɶ': return this._5176; case 'ɯ': return this._5177; case 'ɤ': return this._5178; case 'ʌ': return this._5179; case 'ɑ': return this._5180; case 'u': return this._5181; case 'o': return this._5182; case 'ɔ': return this._5183; case 'ɒ': return this._5184; case this._3649: return this._5185; case this._3861: return this._5186; case 'ä': return this._5187; case 'ɿ': return this._5188; case 'zʷ': return this._5189; case 'ɪ': return this._5190; case 'ɨ': return this._5191; case 'ə': return this._5192; case 'ɜ': return this._5193; case 'ʊ': return this._5194; case 'ɐ': return this._5195; case 'œ': return this._5175; case 'ɵ': return this._5196;
		}
	}
	static _5628(_3642)
	{
		switch (_3642)
		{
			case this._5168: return 'i'; case this._5169: return 'e'; case this._5170: return 'ɛ'; case this._5171: return 'æ'; case this._5172: return 'a'; case this._5173: return 'y'; case this._5174: return 'ø'; case this._5175: return 'œ'; case this._5176: return 'ɶ'; case this._5177: return 'ɯ'; case this._5178: return 'ɤ'; case this._5179: return 'ʌ'; case this._5180: return 'ɑ'; case this._5181: return 'u'; case this._5182: return 'o'; case this._5183: return 'ɔ'; case this._5184: return 'ɒ'; case this._5185: return this._3649; case this._5186: return this._3861; case this._5187: return 'ä'; case this._5188: return 'ɿ'; case this._5189: return 'zʷ'; case this._5190: return 'ɪ'; case this._5191: return 'ɨ'; case this._5192: return 'ə'; case this._5193: return 'ɜ'; case this._5194: return 'ʊ'; case this._5195: return 'ɐ'; case this._5175: return 'œ'; case this._5196: return 'ɵ';
		}
	}
	static _5629(_388)
	{
		return [this._5168, this._5169, this._5170, this._5171, this._5172, this._5173, this._5174, this._5175, this._5176, this._5177, this._5178, this._5179, this._5180, this._5181, this._5182, this._5183, this._5184, this._5185, this._5186, this._5187, this._5188, this._5189, this._5190, this._5191, this._5192, this._5193, this._5194, this._5195, this._5175, this._5196].includes(_388);
	}


	static _5630(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5631; case 'e': return this._5632; case 'ɛ': return this._5633; case 'æ': return this._5634; case 'a': return this._5635; case 'y': return this._5636; case 'ø': return this._5637; case 'œ': return this._5638; case 'ɶ': return this._5639; case 'ɯ': return this._5640; case 'ɤ': return this._5641; case 'ʌ': return this._5642; case 'ɑ': return this._5643; case 'u': return this._5644; case 'o': return this._5645; case 'ɔ': return this._5646; case 'ɒ': return this._5647; case this._3649: return this._5648; case this._3861: return this._5649; case 'ä': return this._5650; case 'ɪ': return this._5651; case 'ɨ': return this._5652; case 'ə': return this._5653; case 'ɜ': return this._5654; case 'ʊ': return this._5655; case 'ɐ': return this._5656; case 'œ': return this._5638; case 'ɵ': return this._5657;
		}
	}
	static _5658(_3642)
	{
		switch (_3642)
		{
			case this._5631: return 'i'; case this._5632: return 'e'; case this._5633: return 'ɛ'; case this._5634: return 'æ'; case this._5635: return 'a'; case this._5636: return 'y'; case this._5637: return 'ø'; case this._5638: return 'œ'; case this._5639: return 'ɶ'; case this._5640: return 'ɯ'; case this._5641: return 'ɤ'; case this._5642: return 'ʌ'; case this._5643: return 'ɑ'; case this._5644: return 'u'; case this._5645: return 'o'; case this._5646: return 'ɔ'; case this._5647: return 'ɒ'; case this._5648: return this._3649; case this._5649: return this._3861; case this._5650: return 'ä'; case this._5651: return 'ɪ'; case this._5652: return 'ɨ'; case this._5653: return 'ə'; case this._5654: return 'ɜ'; case this._5655: return 'ʊ'; case this._5656: return 'ɐ'; case this._5638: return 'œ'; case this._5657: return 'ɵ';
		}
	}
	static _5659(_388)
	{
		return [this._5631, this._5632, this._5633, this._5634, this._5635, this._5636, this._5637, this._5638, this._5639, this._5640, this._5641, this._5642, this._5643, this._5644, this._5645, this._5646, this._5647, this._5648, this._5649, this._5650, this._5651, this._5652, this._5653, this._5654, this._5655, this._5656, this._5638, this._5657].includes(_388);
	}

	static _5660(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5661; case 'e': return this._5662; case 'ɛ': return this._5663; case 'æ': return this._5664; case 'a': return this._5665; case 'y': return this._5666; case 'ø': return this._5667; case 'œ': return this._5668; case 'ɶ': return this._5669; case 'ɯ': return this._5670; case 'ɤ': return this._5671; case 'ʌ': return this._5672; case 'ɑ': return this._5673; case 'u': return this._5674; case 'o': return this._5675; case 'ɔ': return this._5676; case 'ɒ': return this._5677; case this._3649: return this._5678; case this._3861: return this._5679; case 'ä': return this._5680; case 'ɪ': return this._5681; case 'ɨ': return this._5682; case 'ə': return this._5683; case 'ɜ': return this._5684; case 'ʊ': return this._5685; case 'ɐ': return this._5686; case 'œ': return this._5668; case 'ɵ': return this._5687;
		}
	}
	static _5688(_3642)
	{
		switch (_3642)
		{
			case this._5661: return 'i'; case this._5662: return 'e'; case this._5663: return 'ɛ'; case this._5664: return 'æ'; case this._5665: return 'a'; case this._5666: return 'y'; case this._5667: return 'ø'; case this._5668: return 'œ'; case this._5669: return 'ɶ'; case this._5670: return 'ɯ'; case this._5671: return 'ɤ'; case this._5672: return 'ʌ'; case this._5673: return 'ɑ'; case this._5674: return 'u'; case this._5675: return 'o'; case this._5676: return 'ɔ'; case this._5677: return 'ɒ'; case this._5678: return this._3649; case this._5679: return this._3861; case this._5680: return 'ä'; case this._5681: return 'ɪ'; case this._5682: return 'ɨ'; case this._5683: return 'ə'; case this._5684: return 'ɜ'; case this._5685: return 'ʊ'; case this._5686: return 'ɐ'; case this._5668: return 'œ'; case this._5687: return 'ɵ';
		}
	}
	static _5689(_388)
	{
		return [this._5661, this._5662, this._5663, this._5664, this._5665, this._5666, this._5667, this._5668, this._5669, this._5670, this._5671, this._5672, this._5673, this._5674, this._5675, this._5676, this._5677, this._5678, this._5679, this._5680, this._5681, this._5682, this._5683, this._5684, this._5685, this._5686, this._5668, this._5687].includes(_388);
	}

	static _5690(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5691; case 'e': return this._5692; case 'ɛ': return this._5693; case 'æ': return this._5694; case 'a': return this._5695; case 'y': return this._5696; case 'ø': return this._5697; case 'œ': return this._5698; case 'ɶ': return this._5699; case 'ɯ': return this._5700; case 'ɤ': return this._5701; case 'ʌ': return this._5702; case 'ɑ': return this._5703; case 'u': return this._5704; case 'o': return this._5705; case 'ɔ': return this._5706; case 'ɒ': return this._5707; case this._3649: return this._5708; case this._3861: return this._5709; case 'ä': return this._5710; case 'ɪ': return this._5711; case 'ɨ': return this._5712; case 'ə': return this._5713; case 'ɜ': return this._5714; case 'ʊ': return this._5715; case 'ɐ': return this._5716; case 'œ': return this._5698; case 'ɵ': return this._5717;
		}
	}
	static _5718(_3642)
	{
		switch (_3642)
		{
			case this._5691: return 'i'; case this._5692: return 'e'; case this._5693: return 'ɛ'; case this._5694: return 'æ'; case this._5695: return 'a'; case this._5696: return 'y'; case this._5697: return 'ø'; case this._5698: return 'œ'; case this._5699: return 'ɶ'; case this._5700: return 'ɯ'; case this._5701: return 'ɤ'; case this._5702: return 'ʌ'; case this._5703: return 'ɑ'; case this._5704: return 'u'; case this._5705: return 'o'; case this._5706: return 'ɔ'; case this._5707: return 'ɒ'; case this._5708: return this._3649; case this._5709: return this._3861; case this._5710: return 'ä'; case this._5711: return 'ɪ'; case this._5712: return 'ɨ'; case this._5713: return 'ə'; case this._5714: return 'ɜ'; case this._5715: return 'ʊ'; case this._5716: return 'ɐ'; case this._5698: return 'œ'; case this._5717: return 'ɵ';
		}
	}
	static _5719(_388)
	{
		return [this._5691, this._5692, this._5693, this._5694, this._5695, this._5696, this._5697, this._5698, this._5699, this._5700, this._5701, this._5702, this._5703, this._5704, this._5705, this._5706, this._5707, this._5708, this._5709, this._5710, this._5711, this._5712, this._5713, this._5714, this._5715, this._5716, this._5698, this._5717].includes(_388);
	}

	static _5720(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5197; case 'e': return this._5198; case 'ɛ': return this._5199; case 'æ': return this._5200; case 'a': return this._5201; case 'y': return this._5202; case 'ø': return this._5203; case 'œ': return this._5204; case 'ɶ': return this._5205; case 'ɯ': return this._5206; case 'ɤ': return this._5207; case 'ʌ': return this._5208; case 'ɑ': return this._5209; case 'u': return this._5210; case 'o': return this._5211; case 'ɔ': return this._5212; case 'ɒ': return this._5213; case this._3649: return this._5214; case this._3861: return this._5215; case 'ä': return this._5216; case 'ʅ': return this._5217; case 'ɪ': return this._5218; case 'ɨ': return this._5219; case 'ə': return this._5220; case 'ɜ': return this._5221; case 'ʊ': return this._5222; case 'ɐ': return this._5223; case 'œ': return this._5204; case 'ɵ': return this._5224;
		}
	}
	static _5721(_3642)
	{
		switch (_3642)
		{
			case this._5197: return 'i'; case this._5198: return 'e'; case this._5199: return 'ɛ'; case this._5200: return 'æ'; case this._5201: return 'a'; case this._5202: return 'y'; case this._5203: return 'ø'; case this._5204: return 'œ'; case this._5205: return 'ɶ'; case this._5206: return 'ɯ'; case this._5207: return 'ɤ'; case this._5208: return 'ʌ'; case this._5209: return 'ɑ'; case this._5210: return 'u'; case this._5211: return 'o'; case this._5212: return 'ɔ'; case this._5213: return 'ɒ'; case this._5214: return this._3649; case this._5215: return this._3861; case this._5216: return 'ä'; case this._5217: return 'ʅ'; case this._5218: return 'ɪ'; case this._5219: return 'ɨ'; case this._5220: return 'ə'; case this._5221: return 'ɜ'; case this._5222: return 'ʊ'; case this._5223: return 'ɐ'; case this._5204: return 'œ'; case this._5224: return 'ɵ';
		}
	}
	static _5722(_388)
	{
		return [this._5197, this._5198, this._5199, this._5200, this._5201, this._5202, this._5203, this._5204, this._5205, this._5206, this._5207, this._5208, this._5209, this._5210, this._5211, this._5212, this._5213, this._5214, this._5215, this._5216, this._5217, this._5218, this._5219, this._5220, this._5221, this._5222, this._5223, this._5204, this._5224].includes(_388);
	}

	static _5723(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5225; case 'e': return this._5226; case 'ɛ': return this._5227; case 'æ': return this._5228; case 'a': return this._5229; case 'y': return this._5230; case 'ø': return this._5231; case 'œ': return this._5232; case 'ɶ': return this._5233; case 'ɯ': return this._5234; case 'ɤ': return this._5235; case 'ʌ': return this._5236; case 'ɑ': return this._5237; case 'u': return this._5238; case 'o': return this._5239; case 'ɔ': return this._5240; case 'ɒ': return this._5241; case this._3649: return this._5242; case this._3861: return this._5243; case 'ä': return this._5244; case 'ʅ': return this._5245; case 'ɪ': return this._5246; case 'ɨ': return this._5247; case 'ə': return this._5248; case 'ɜ': return this._5249; case 'ʊ': return this._5250; case 'ɐ': return this._5251; case 'œ': return this._5232; case 'ɵ': return this._5252;
		}
	}
	static _5724(_3642)
	{
		switch (_3642)
		{
			case this._5225: return 'i'; case this._5226: return 'e'; case this._5227: return 'ɛ'; case this._5228: return 'æ'; case this._5229: return 'a'; case this._5230: return 'y'; case this._5231: return 'ø'; case this._5232: return 'œ'; case this._5233: return 'ɶ'; case this._5234: return 'ɯ'; case this._5235: return 'ɤ'; case this._5236: return 'ʌ'; case this._5237: return 'ɑ'; case this._5238: return 'u'; case this._5239: return 'o'; case this._5240: return 'ɔ'; case this._5241: return 'ɒ'; case this._5242: return this._3649; case this._5243: return this._3861; case this._5244: return 'ä'; case this._5245: return 'ʅ'; case this._5246: return 'ɪ'; case this._5247: return 'ɨ'; case this._5248: return 'ə'; case this._5249: return 'ɜ'; case this._5250: return 'ʊ'; case this._5251: return 'ɐ'; case this._5232: return 'œ'; case this._5252: return 'ɵ';
		}
	}
	static _5725(_388)
	{
		return [this._5225, this._5226, this._5227, this._5228, this._5229, this._5230, this._5231, this._5232, this._5233, this._5234, this._5235, this._5236, this._5237, this._5238, this._5239, this._5240, this._5241, this._5242, this._5243, this._5244, this._5245, this._5246, this._5247, this._5248, this._5249, this._5250, this._5251, this._5232, this._5252].includes(_388);
	}

	static _5726(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5253; case 'e': return this._5254; case 'ɛ': return this._5255; case 'æ': return this._5256; case 'a': return this._5257; case 'y': return this._5258; case 'ø': return this._5259; case 'œ': return this._5260; case 'ɶ': return this._5261; case 'ɯ': return this._5262; case 'ɤ': return this._5263; case 'ʌ': return this._5264; case 'ɑ': return this._5265; case 'u': return this._5266; case 'o': return this._5267; case 'ɔ': return this._5268; case 'ɒ': return this._5269; case this._3649: return this._5270; case this._3861: return this._5271; case 'ä': return this._5272; case 'ʅ': return this._5273; case 'ɪ': return this._5274; case 'ɨ': return this._5275; case 'ə': return this._5276; case 'ɜ': return this._5277; case 'ʊ': return this._5278; case 'ɐ': return this._5279; case 'œ': return this._5260; case 'ɵ': return this._5280;
		}
	}
	static _5727(_3642)
	{
		switch (_3642)
		{
			case this._5253: return 'i'; case this._5254: return 'e'; case this._5255: return 'ɛ'; case this._5256: return 'æ'; case this._5257: return 'a'; case this._5258: return 'y'; case this._5259: return 'ø'; case this._5260: return 'œ'; case this._5261: return 'ɶ'; case this._5262: return 'ɯ'; case this._5263: return 'ɤ'; case this._5264: return 'ʌ'; case this._5265: return 'ɑ'; case this._5266: return 'u'; case this._5267: return 'o'; case this._5268: return 'ɔ'; case this._5269: return 'ɒ'; case this._5270: return this._3649; case this._5271: return this._3861; case this._5272: return 'ä'; case this._5273: return 'ʅ'; case this._5274: return 'ɪ'; case this._5275: return 'ɨ'; case this._5276: return 'ə'; case this._5277: return 'ɜ'; case this._5278: return 'ʊ'; case this._5279: return 'ɐ'; case this._5260: return 'œ'; case this._5280: return 'ɵ';
		}
	}
	static _5728(_388)
	{
		return [this._5253, this._5254, this._5255, this._5256, this._5257, this._5258, this._5259, this._5260, this._5261, this._5262, this._5263, this._5264, this._5265, this._5266, this._5267, this._5268, this._5269, this._5270, this._5271, this._5272, this._5273, this._5274, this._5275, this._5276, this._5277, this._5278, this._5279, this._5260, this._5280].includes(_388);
	}

	static _5729(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5281; case 'e': return this._5282; case 'ɛ': return this._5283; case 'æ': return this._5284; case 'a': return this._5285; case 'y': return this._5286; case 'ø': return this._5287; case 'œ': return this._5288; case 'ɶ': return this._5289; case 'ɯ': return this._5290; case 'ɤ': return this._5291; case 'ʌ': return this._5292; case 'ɑ': return this._5293; case 'u': return this._5294; case 'o': return this._5295; case 'ɔ': return this._5296; case 'ɒ': return this._5297; case this._3649: return this._5298; case this._3861: return this._5299; case 'ä': return this._5300; case 'ɿ': return this._5301; case 'ɹ': return this._5302; case 'ɪ': return this._5303; case 'ɨ': return this._5304; case 'ə': return this._5305; case 'ɜ': return this._5306; case 'ʊ': return this._5307; case 'ɐ': return this._5308; case 'œ': return this._5288; case 'ɵ': return this._5309;
		}
	}
	static _5730(_3642)
	{
		switch (_3642)
		{
			case this._5281: return 'i'; case this._5282: return 'e'; case this._5283: return 'ɛ'; case this._5284: return 'æ'; case this._5285: return 'a'; case this._5286: return 'y'; case this._5287: return 'ø'; case this._5288: return 'œ'; case this._5289: return 'ɶ'; case this._5290: return 'ɯ'; case this._5291: return 'ɤ'; case this._5292: return 'ʌ'; case this._5293: return 'ɑ'; case this._5294: return 'u'; case this._5295: return 'o'; case this._5296: return 'ɔ'; case this._5297: return 'ɒ'; case this._5298: return this._3649; case this._5299: return this._3861; case this._5300: return 'ä'; case this._5301: return 'ɿ'; case this._5302: return 'ɹ'; case this._5303: return 'ɪ'; case this._5304: return 'ɨ'; case this._5305: return 'ə'; case this._5306: return 'ɜ'; case this._5307: return 'ʊ'; case this._5308: return 'ɐ'; case this._5288: return 'œ'; case this._5309: return 'ɵ';
		}
	}
	static _5731(_388)
	{
		return [this._5281, this._5282, this._5283, this._5284, this._5285, this._5286, this._5287, this._5288, this._5289, this._5290, this._5291, this._5292, this._5293, this._5294, this._5295, this._5296, this._5297, this._5298, this._5299, this._5300, this._5301, this._5302, this._5303, this._5304, this._5305, this._5306, this._5307, this._5308, this._5288, this._5309].includes(_388);
	}

	static _5732(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5310; case 'e': return this._5311; case 'ɛ': return this._5312; case 'æ': return this._5313; case 'a': return this._5314; case 'y': return this._5315; case 'ø': return this._5316; case 'œ': return this._5317; case 'ɶ': return this._5318; case 'ɯ': return this._5319; case 'ɤ': return this._5320; case 'ʌ': return this._5321; case 'ɑ': return this._5322; case 'u': return this._5323; case 'o': return this._5324; case 'ɔ': return this._5325; case 'ɒ': return this._5326; case this._3649: return this._5327; case this._3861: return this._5328; case 'ä': return this._5329; case 'ɿ': return this._5330; case 'ɹ': return this._5331; case 'ɪ': return this._5332; case 'ɨ': return this._5333; case 'ə': return this._5334; case 'ɜ': return this._5335; case 'ʊ': return this._5336; case 'ɐ': return this._5337; case 'œ': return this._5317; case 'ɵ': return this._5338;
		}
	}
	static _5733(_3642)
	{
		switch (_3642)
		{
			case this._5310: return 'i'; case this._5311: return 'e'; case this._5312: return 'ɛ'; case this._5313: return 'æ'; case this._5314: return 'a'; case this._5315: return 'y'; case this._5316: return 'ø'; case this._5317: return 'œ'; case this._5318: return 'ɶ'; case this._5319: return 'ɯ'; case this._5320: return 'ɤ'; case this._5321: return 'ʌ'; case this._5322: return 'ɑ'; case this._5323: return 'u'; case this._5324: return 'o'; case this._5325: return 'ɔ'; case this._5326: return 'ɒ'; case this._5327: return this._3649; case this._5328: return this._3861; case this._5329: return 'ä'; case this._5330: return 'ɿ'; case this._5331: return 'ɹ'; case this._5332: return 'ɪ'; case this._5333: return 'ɨ'; case this._5334: return 'ə'; case this._5335: return 'ɜ'; case this._5336: return 'ʊ'; case this._5337: return 'ɐ'; case this._5317: return 'œ'; case this._5338: return 'ɵ';
		}
	}
	static _5734(_388)
	{
		return [this._5310, this._5311, this._5312, this._5313, this._5314, this._5315, this._5316, this._5317, this._5318, this._5319, this._5320, this._5321, this._5322, this._5323, this._5324, this._5325, this._5326, this._5327, this._5328, this._5329, this._5330, this._5331, this._5332, this._5333, this._5334, this._5335, this._5336, this._5337, this._5317, this._5338].includes(_388);
	}

	static _5735(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5339; case 'e': return this._5340; case 'ɛ': return this._5341; case 'æ': return this._5342; case 'a': return this._5343; case 'y': return this._5344; case 'ø': return this._5345; case 'œ': return this._5346; case 'ɶ': return this._5347; case 'ɯ': return this._5348; case 'ɤ': return this._5349; case 'ʌ': return this._5350; case 'ɑ': return this._5351; case 'u': return this._5352; case 'o': return this._5353; case 'ɔ': return this._5354; case 'ɒ': return this._5355; case this._3649: return this._5356; case this._3861: return this._5357; case 'ä': return this._5358; case 'ʅ': return this._5359; case 'ɪ': return this._5360; case 'ɨ': return this._5361; case 'ə': return this._5362; case 'ɜ': return this._5363; case 'ʊ': return this._5364; case 'ɐ': return this._5365; case 'œ': return this._5346; case 'ɵ': return this._5366;
		}
	}
	static _5736(_3642)
	{
		switch (_3642)
		{
			case this._5339: return 'i'; case this._5340: return 'e'; case this._5341: return 'ɛ'; case this._5342: return 'æ'; case this._5343: return 'a'; case this._5344: return 'y'; case this._5345: return 'ø'; case this._5346: return 'œ'; case this._5347: return 'ɶ'; case this._5348: return 'ɯ'; case this._5349: return 'ɤ'; case this._5350: return 'ʌ'; case this._5351: return 'ɑ'; case this._5352: return 'u'; case this._5353: return 'o'; case this._5354: return 'ɔ'; case this._5355: return 'ɒ'; case this._5356: return this._3649; case this._5357: return this._3861; case this._5358: return 'ä'; case this._5359: return 'ʅ'; case this._5360: return 'ɪ'; case this._5361: return 'ɨ'; case this._5362: return 'ə'; case this._5363: return 'ɜ'; case this._5364: return 'ʊ'; case this._5365: return 'ɐ'; case this._5346: return 'œ'; case this._5366: return 'ɵ';
		}
	}
	static _5737(_388)
	{
		return [this._5339, this._5340, this._5341, this._5342, this._5343, this._5344, this._5345, this._5346, this._5347, this._5348, this._5349, this._5350, this._5351, this._5352, this._5353, this._5354, this._5355, this._5356, this._5357, this._5358, this._5359, this._5360, this._5361, this._5362, this._5363, this._5364, this._5365, this._5346, this._5366].includes(_388);
	}

	static _5738(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5367; case 'e': return this._5368; case 'ɛ': return this._5369; case 'æ': return this._5370; case 'a': return this._5371; case 'y': return this._5372; case 'ø': return this._5373; case 'œ': return this._5374; case 'ɶ': return this._5375; case 'ɯ': return this._5376; case 'ɤ': return this._5377; case 'ʌ': return this._5378; case 'ɑ': return this._5379; case 'u': return this._5380; case 'o': return this._5381; case 'ɔ': return this._5382; case 'ɒ': return this._5383; case this._3649: return this._5384; case this._3861: return this._5385; case 'ä': return this._5386; case 'ʅ': return this._5387; case 'ɪ': return this._5388; case 'ɨ': return this._5389; case 'ə': return this._5390; case 'ɜ': return this._5391; case 'ʊ': return this._5392; case 'ɐ': return this._5393; case 'œ': return this._5374; case 'ɵ': return this._5394;
		}
	}
	static _5739(_3642)
	{
		switch (_3642)
		{
			case this._5367: return 'i'; case this._5368: return 'e'; case this._5369: return 'ɛ'; case this._5370: return 'æ'; case this._5371: return 'a'; case this._5372: return 'y'; case this._5373: return 'ø'; case this._5374: return 'œ'; case this._5375: return 'ɶ'; case this._5376: return 'ɯ'; case this._5377: return 'ɤ'; case this._5378: return 'ʌ'; case this._5379: return 'ɑ'; case this._5380: return 'u'; case this._5381: return 'o'; case this._5382: return 'ɔ'; case this._5383: return 'ɒ'; case this._5384: return this._3649; case this._5385: return this._3861; case this._5386: return 'ä'; case this._5387: return 'ʅ'; case this._5388: return 'ɪ'; case this._5389: return 'ɨ'; case this._5390: return 'ə'; case this._5391: return 'ɜ'; case this._5392: return 'ʊ'; case this._5393: return 'ɐ'; case this._5374: return 'œ'; case this._5394: return 'ɵ';
		}
	}
	static _5740(_388)
	{
		return [this._5367, this._5368, this._5369, this._5370, this._5371, this._5372, this._5373, this._5374, this._5375, this._5376, this._5377, this._5378, this._5379, this._5380, this._5381, this._5382, this._5383, this._5384, this._5385, this._5386, this._5387, this._5388, this._5389, this._5390, this._5391, this._5392, this._5393, this._5374, this._5394].includes(_388);
	}

	static _5741(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5742; case 'e': return this._5743; case 'ɛ': return this._5744; case 'æ': return this._5745; case 'a': return this._5746; case 'y': return this._5747; case 'ø': return this._5748; case 'œ': return this._5749; case 'ɶ': return this._5750; case 'ɯ': return this._5751; case 'ɤ': return this._5752; case 'ʌ': return this._5753; case 'ɑ': return this._5754; case 'u': return this._5755; case 'o': return this._5756; case 'ɔ': return this._5757; case 'ɒ': return this._5758; case this._3649: return this._5759; case this._3861: return this._5760; case 'ä': return this._5761; case 'ɪ': return this._5762; case 'ɨ': return this._5763; case 'ə': return this._5764; case 'ɜ': return this._5765; case 'ʊ': return this._5766; case 'ɐ': return this._5767; case 'œ': return this._5749; case 'ɵ': return this._5768;
		}
	}
	static _5769(_3642)
	{
		switch (_3642)
		{
			case this._5742: return 'i'; case this._5743: return 'e'; case this._5744: return 'ɛ'; case this._5745: return 'æ'; case this._5746: return 'a'; case this._5747: return 'y'; case this._5748: return 'ø'; case this._5749: return 'œ'; case this._5750: return 'ɶ'; case this._5751: return 'ɯ'; case this._5752: return 'ɤ'; case this._5753: return 'ʌ'; case this._5754: return 'ɑ'; case this._5755: return 'u'; case this._5756: return 'o'; case this._5757: return 'ɔ'; case this._5758: return 'ɒ'; case this._5759: return this._3649; case this._5760: return this._3861; case this._5761: return 'ä'; case this._5762: return 'ɪ'; case this._5763: return 'ɨ'; case this._5764: return 'ə'; case this._5765: return 'ɜ'; case this._5766: return 'ʊ'; case this._5767: return 'ɐ'; case this._5749: return 'œ'; case this._5768: return 'ɵ';
		}
	}
	static _5770(_388)
	{
		return [this._5742, this._5743, this._5744, this._5745, this._5746, this._5747, this._5748, this._5749, this._5750, this._5751, this._5752, this._5753, this._5754, this._5755, this._5756, this._5757, this._5758, this._5759, this._5760, this._5761, this._5762, this._5763, this._5764, this._5765, this._5766, this._5767, this._5749, this._5768].includes(_388);
	}

	static _5771(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._5772; case 'e': return this._5773; case 'ɛ': return this._5774; case 'æ': return this._5775; case 'a': return this._5776; case 'y': return this._5777; case 'ø': return this._5778; case 'œ': return this._5779; case 'ɶ': return this._5780; case 'ɯ': return this._5781; case 'ɤ': return this._5782; case 'ʌ': return this._5783; case 'ɑ': return this._5784; case 'u': return this._5785; case 'o': return this._5786; case 'ɔ': return this._5787; case 'ɒ': return this._5788; case this._3649: return this._5789; case this._3861: return this._5790; case 'ä': return this._5791; case 'ɪ': return this._5792; case 'ɨ': return this._5793; case 'ə': return this._5794; case 'ɜ': return this._5795; case 'ʊ': return this._5796; case 'ɐ': return this._5797; case 'œ': return this._5779; case 'ɵ': return this._5798;
		}
	}
	static _5799(_3642)
	{
		switch (_3642)
		{
			case this._5772: return 'i'; case this._5773: return 'e'; case this._5774: return 'ɛ'; case this._5775: return 'æ'; case this._5776: return 'a'; case this._5777: return 'y'; case this._5778: return 'ø'; case this._5779: return 'œ'; case this._5780: return 'ɶ'; case this._5781: return 'ɯ'; case this._5782: return 'ɤ'; case this._5783: return 'ʌ'; case this._5784: return 'ɑ'; case this._5785: return 'u'; case this._5786: return 'o'; case this._5787: return 'ɔ'; case this._5788: return 'ɒ'; case this._5789: return this._3649; case this._5790: return this._3861; case this._5791: return 'ä'; case this._5792: return 'ɪ'; case this._5793: return 'ɨ'; case this._5794: return 'ə'; case this._5795: return 'ɜ'; case this._5796: return 'ʊ'; case this._5797: return 'ɐ'; case this._5779: return 'œ'; case this._5798: return 'ɵ';
		}
	}
	static _5800(_388)
	{
		return [this._5772, this._5773, this._5774, this._5775, this._5776, this._5777, this._5778, this._5779, this._5780, this._5781, this._5782, this._5783, this._5784, this._5785, this._5786, this._5787, this._5788, this._5789, this._5790, this._5791, this._5792, this._5793, this._5794, this._5795, this._5796, this._5797, this._5779, this._5798].includes(_388);
	}
	

	
	static _5801(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4319; case 'e': return this._4320; case 'ɛ': return this._4321; case 'æ': return this._4322; case 'a': return this._4323; case 'y': return this._4324; case 'ø': return this._4325; case 'œ': return this._4326; case 'ɶ': return this._4327; case 'ɯ': return this._4328; case 'ɤ': return this._4329; case 'ʌ': return this._4330; case 'ɑ': return this._4331; case 'u': return this._4332; case 'o': return this._4333; case 'ɔ': return this._4334; case 'ɒ': return this._4335; case this._3649: return this._4336; case this._3861: return this._4337; case 'ä': return this._4338; case 'ɪ': return this._4339; case 'ɨ': return this._4340; case 'ə': return this._4341; case 'ɜ': return this._4342; case 'ʊ': return this._4343; case 'ɐ': return this._4344; case 'ʋ': return this._4345; case 'œ': return this._4326; case 'ɵ': return this._4346;
		}
	}
	static _5802(_3642)
	{
		switch (_3642)
		{
			case this._4319: return 'i'; case this._4320: return 'e'; case this._4321: return 'ɛ'; case this._4322: return 'æ'; case this._4323: return 'a'; case this._4324: return 'y'; case this._4325: return 'ø'; case this._4326: return 'œ'; case this._4327: return 'ɶ'; case this._4328: return 'ɯ'; case this._4329: return 'ɤ'; case this._4330: return 'ʌ'; case this._4331: return 'ɑ'; case this._4332: return 'u'; case this._4333: return 'o'; case this._4334: return 'ɔ'; case this._4335: return 'ɒ'; case this._4336: return this._3649; case this._4337: return this._3861; case this._4338: return 'ä'; case this._4339: return 'ɪ'; case this._4340: return 'ɨ'; case this._4341: return 'ə'; case this._4342: return 'ɜ'; case this._4343: return 'ʊ'; case this._4344: return 'ɐ'; case this._4326: return 'œ'; case this._4346: return 'ɵ';
		}
	}
	static _5803(_388)
	{
		return [this._4319, this._4320, this._4321, this._4322, this._4323, this._4324, this._4325, this._4326, this._4327, this._4328, this._4329, this._4330, this._4331, this._4332, this._4333, this._4334, this._4335, this._4336, this._4337, this._4338, this._4339, this._4340, this._4341, this._4342, this._4343, this._4344, this._4345, this._4326, this._4346].includes(_388);
	}

	static _5804(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4347; case 'e': return this._4348; case 'ɛ': return this._4349; case 'æ': return this._4350; case 'a': return this._4351; case 'y': return this._4352; case 'ø': return this._4353; case 'œ': return this._4354; case 'ɶ': return this._4355; case 'ɯ': return this._4356; case 'ɤ': return this._4357; case 'ʌ': return this._4358; case 'ɑ': return this._4359; case 'u': return this._4360; case 'o': return this._4361; case 'ɔ': return this._4362; case 'ɒ': return this._4363; case this._3649: return this._4364; case this._3861: return this._4365; case 'ä': return this._4366; case 'ɪ': return this._4367; case 'ɨ': return this._4368; case 'ə': return this._4369; case 'ɜ': return this._4370; case 'ʊ': return this._4371; case 'ɐ': return this._4372; case 'ʋ': return this._4373; case 'œ': return this._4354; case 'ɵ': return this._4374;
		}
	}
	static _5805(_3642)
	{
		switch (_3642)
		{
			case this._4347: return 'i'; case this._4348: return 'e'; case this._4349: return 'ɛ'; case this._4350: return 'æ'; case this._4351: return 'a'; case this._4352: return 'y'; case this._4353: return 'ø'; case this._4354: return 'œ'; case this._4355: return 'ɶ'; case this._4356: return 'ɯ'; case this._4357: return 'ɤ'; case this._4358: return 'ʌ'; case this._4359: return 'ɑ'; case this._4360: return 'u'; case this._4361: return 'o'; case this._4362: return 'ɔ'; case this._4363: return 'ɒ'; case this._4364: return this._3649; case this._4365: return this._3861; case this._4366: return 'ä'; case this._4367: return 'ɪ'; case this._4368: return 'ɨ'; case this._4369: return 'ə'; case this._4370: return 'ɜ'; case this._4371: return 'ʊ'; case this._4372: return 'ɐ'; case this._4373: return 'ʋ'; case this._4354: return 'œ'; case this._4374: return 'ɵ';
		}
	}
	static _5806(_388)
	{
		return [this._4347, this._4348, this._4349, this._4350, this._4351, this._4352, this._4353, this._4354, this._4355, this._4356, this._4357, this._4358, this._4359, this._4360, this._4361, this._4362, this._4363, this._4364, this._4365, this._4366, this._4367, this._4368, this._4369, this._4370, this._4371, this._4372, this._4373, this._4354, this._4374].includes(_388);
	}
	static _5807(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4431; case 'e': return this._4432; case 'ɛ': return this._4433; case 'æ': return this._4434; case 'a': return this._4435; case 'y': return this._4436; case 'ø': return this._4437; case 'œ': return this._4438; case 'ɶ': return this._4439; case 'ɯ': return this._4440; case 'ɤ': return this._4441; case 'ʌ': return this._4442; case 'ɑ': return this._4443; case 'u': return this._4444; case 'o': return this._4445; case 'ɔ': return this._4446; case 'ɒ': return this._4447; case this._3649: return this._4448; case this._3861: return this._4449; case 'ä': return this._4450; case 'ɪ': return this._4451; case 'ɨ': return this._4452; case 'ə': return this._4453; case 'ɜ': return this._4454; case 'ʊ': return this._4455; case 'ɐ': return this._4456; case 'œ': return this._4438; case 'ɵ': return this._4457;
		}
	}
	static _5808(_3642)
	{
		switch (_3642)
		{
			case this._4431: return 'i'; case this._4432: return 'e'; case this._4433: return 'ɛ'; case this._4434: return 'æ'; case this._4435: return 'a'; case this._4436: return 'y'; case this._4437: return 'ø'; case this._4438: return 'œ'; case this._4439: return 'ɶ'; case this._4440: return 'ɯ'; case this._4441: return 'ɤ'; case this._4442: return 'ʌ'; case this._4443: return 'ɑ'; case this._4444: return 'u'; case this._4445: return 'o'; case this._4446: return 'ɔ'; case this._4447: return 'ɒ'; case this._4448: return this._3649; case this._4449: return this._3861; case this._4450: return 'ä'; case this._4451: return 'ɪ'; case this._4452: return 'ɨ'; case this._4453: return 'ə'; case this._4454: return 'ɜ'; case this._4455: return 'ʊ'; case this._4456: return 'ɐ'; case this._4438: return 'œ'; case this._4457: return 'ɵ';
		}
	}
	static _3621(_388)
	{
		return [this._4431, this._4432, this._4433, this._4434, this._4435, this._4436, this._4437, this._4438, this._4439, this._4440, this._4441, this._4442, this._4443, this._4444, this._4445, this._4446, this._4447, this._4448, this._4449, this._4450, this._4451, this._4452, this._4453, this._4454, this._4455, this._4456, this._4438, this._4457].includes(_388);
	}
	static _5809(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4375; case 'e': return this._4376; case 'ɛ': return this._4377; case 'æ': return this._4378; case 'a': return this._4379; case 'y': return this._4380; case 'ø': return this._4381; case 'œ': return this._4382; case 'ɶ': return this._4383; case 'ɯ': return this._4384; case 'ɤ': return this._4385; case 'ʌ': return this._4386; case 'ɑ': return this._4387; case 'u': return this._4388; case 'o': return this._4389; case 'ɔ': return this._4390; case 'ɒ': return this._4391; case this._3649: return this._4392; case this._3861: return this._4393; case 'ä': return this._4394; case 'ɪ': return this._4395; case 'ɨ': return this._4396; case 'ə': return this._4397; case 'ɜ': return this._4398; case 'ʊ': return this._4399; case 'ɐ': return this._4400; case 'ʋ': return this._4401; case 'œ': return this._4382; case 'ɵ': return this._4402;
		}
	}
	static _5810(_3642)
	{
		switch (_3642)
		{
			case this._4375: return 'i'; case this._4376: return 'e'; case this._4377: return 'ɛ'; case this._4378: return 'æ'; case this._4379: return 'a'; case this._4380: return 'y'; case this._4381: return 'ø'; case this._4382: return 'œ'; case this._4383: return 'ɶ'; case this._4384: return 'ɯ'; case this._4385: return 'ɤ'; case this._4386: return 'ʌ'; case this._4387: return 'ɑ'; case this._4388: return 'u'; case this._4389: return 'o'; case this._4390: return 'ɔ'; case this._4391: return 'ɒ'; case this._4392: return this._3649; case this._4393: return this._3861; case this._4394: return 'ä'; case this._4395: return 'ɪ'; case this._4396: return 'ɨ'; case this._4397: return 'ə'; case this._4398: return 'ɜ'; case this._4399: return 'ʊ'; case this._4400: return 'ɐ'; case this._4401: return 'ʋ'; case this._4382: return 'œ'; case this._4402: return 'ɵ';
		}
	}
	static _5811(_388)
	{
		return [this._4375, this._4376, this._4377, this._4378, this._4379, this._4380, this._4381, this._4382, this._4383, this._4384, this._4385, this._4386, this._4387, this._4388, this._4389, this._4390, this._4391, this._4392, this._4393, this._4394, this._4395, this._4396, this._4397, this._4398, this._4399, this._4400, this._4401, this._4382, this._4402].includes(_388);
	}
	static _5812(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4403; case 'e': return this._4404; case 'ɛ': return this._4405; case 'æ': return this._4406; case 'a': return this._4407; case 'y': return this._4408; case 'ø': return this._4409; case 'œ': return this._4410; case 'ɶ': return this._4411; case 'ɯ': return this._4412; case 'ɤ': return this._4413; case 'ʌ': return this._4414; case 'ɑ': return this._4415; case 'u': return this._4416; case 'o': return this._4417; case 'ɔ': return this._4418; case 'ɒ': return this._4419; case this._3649: return this._4420; case this._3861: return this._4421; case 'ä': return this._4422; case 'ɪ': return this._4423; case 'ɨ': return this._4424; case 'ə': return this._4425; case 'ɜ': return this._4426; case 'ʊ': return this._4427; case 'ɐ': return this._4428; case 'ʋ': return this._4429; case 'œ': return this._4410; case 'ɵ': return this._4430;
		}
	}
	static _5813(_3642)
	{
		switch (_3642)
		{
			case this._4403: return 'i'; case this._4404: return 'e'; case this._4405: return 'ɛ'; case this._4406: return 'æ'; case this._4407: return 'a'; case this._4408: return 'y'; case this._4409: return 'ø'; case this._4410: return 'œ'; case this._4411: return 'ɶ'; case this._4412: return 'ɯ'; case this._4413: return 'ɤ'; case this._4414: return 'ʌ'; case this._4415: return 'ɑ'; case this._4416: return 'u'; case this._4417: return 'o'; case this._4418: return 'ɔ'; case this._4419: return 'ɒ'; case this._4420: return this._3649; case this._4421: return this._3861; case this._4422: return 'ä'; case this._4423: return 'ɪ'; case this._4424: return 'ɨ'; case this._4425: return 'ə'; case this._4426: return 'ɜ'; case this._4427: return 'ʊ'; case this._4428: return 'ɐ'; case this._4429: return 'ʋ'; case this._4410: return 'œ'; case this._4430: return 'ɵ';
		}
	}
	static _5814(_388)
	{
		return [this._4403, this._4404, this._4405, this._4406, this._4407, this._4408, this._4409, this._4410, this._4411, this._4412, this._4413, this._4414, this._4415, this._4416, this._4417, this._4418, this._4419, this._4420, this._4421, this._4422, this._4423, this._4424, this._4425, this._4426, this._4427, this._4428, this._4429, this._4410, this._4430].includes(_388);
	}



	static _5815(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4458; case 'e': return this._4459; case 'ɛ': return this._4460; case 'æ': return this._4461; case 'a': return this._4462; case 'y': return this._4463; case 'ø': return this._4464; case 'œ': return this._4465; case 'ɶ': return this._4466; case 'ɯ': return this._4467; case 'ɤ': return this._4468; case 'ʌ': return this._4469; case 'ɑ': return this._4470; case 'u': return this._4471; case 'o': return this._4472; case 'ɔ': return this._4473; case 'ɒ': return this._4474; case this._3649: return this._4475; case this._3861: return this._4476; case 'ä': return this._4477; case 'ɪ': return this._4478; case 'ɨ': return this._4479; case 'ə': return this._4480; case 'ɜ': return this._4481; case 'ʊ': return this._4482; case 'ɐ': return this._4483; case 'ʋ': return this._4484; case 'œ': return this._4465; case 'ɵ': return this._4485;
		}
	}
	static _5816(_388)
	{
		return [this._4458, this._4459, this._4460, this._4461, this._4462, this._4463, this._4464, this._4465, this._4466, this._4467, this._4468, this._4469, this._4470, this._4471, this._4472, this._4473, this._4474, this._4475, this._4476, this._4477, this._4478, this._4479, this._4480, this._4481, this._4482, this._4483, this._4484, this._4465, this._4485].includes(_388);
	}

	static _5817(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4486; case 'e': return this._4487; case 'ɛ': return this._4488; case 'æ': return this._4489; case 'a': return this._4490; case 'y': return this._4491; case 'ø': return this._4492; case 'œ': return this._4493; case 'ɶ': return this._4494; case 'ɯ': return this._4495; case 'ɤ': return this._4496; case 'ʌ': return this._4497; case 'ɑ': return this._4498; case 'u': return this._4499; case 'o': return this._4500; case 'ɔ': return this._4501; case 'ɒ': return this._4502; case this._3649: return this._4503; case this._3861: return this._4504; case 'ä': return this._4505; case 'ɪ': return this._4506; case 'ɨ': return this._4507; case 'ə': return this._4508; case 'ɜ': return this._4509; case 'ʊ': return this._4510; case 'ɐ': return this._4511; case 'ʋ': return this._4512; case 'œ': return this._4493; case 'ɵ': return this._4513;
		}
	}
	static _5818(_3642)
	{
		switch (_3642)
		{
			case this._4486: return 'i'; case this._4487: return 'e'; case this._4488: return 'ɛ'; case this._4489: return 'æ'; case this._4490: return 'a'; case this._4491: return 'y'; case this._4492: return 'ø'; case this._4493: return 'œ'; case this._4494: return 'ɶ'; case this._4495: return 'ɯ'; case this._4496: return 'ɤ'; case this._4497: return 'ʌ'; case this._4498: return 'ɑ'; case this._4499: return 'u'; case this._4500: return 'o'; case this._4501: return 'ɔ'; case this._4502: return 'ɒ'; case this._4503: return this._3649; case this._4504: return this._3861; case this._4505: return 'ä'; case this._4506: return 'ɪ'; case this._4507: return 'ɨ'; case this._4508: return 'ə'; case this._4509: return 'ɜ'; case this._4510: return 'ʊ'; case this._4511: return 'ɐ'; case this._4512: return 'ʋ'; case this._4493: return 'œ'; case this._4513: return 'ɵ';
		}
	}
	static _5819(_388)
	{
		return [this._4486, this._4487, this._4488, this._4489, this._4490, this._4491, this._4492, this._4493, this._4494, this._4495, this._4496, this._4497, this._4498, this._4499, this._4500, this._4501, this._4502, this._4503, this._4504, this._4505, this._4506, this._4507, this._4508, this._4509, this._4510, this._4511, this._4512, this._4493, this._4513].includes(_388);
	}
	static _5820(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4514; case 'e': return this._4515; case 'ɛ': return this._4516; case 'æ': return this._4517; case 'a': return this._4518; case 'y': return this._4519; case 'ø': return this._4520; case 'œ': return this._4521; case 'ɶ': return this._4522; case 'ɯ': return this._4523; case 'ɤ': return this._4524; case 'ʌ': return this._4525; case 'ɑ': return this._4526; case 'u': return this._4527; case 'o': return this._4528; case 'ɔ': return this._4529; case 'ɒ': return this._4530; case this._3649: return this._4531; case this._3861: return this._4532; case 'ä': return this._4533; case 'ɪ': return this._4534; case 'ɨ': return this._4535; case 'ə': return this._4536; case 'ɜ': return this._4537; case 'ʊ': return this._4538; case 'ɐ': return this._4539; case 'ʋ': return this._4540; case 'œ': return this._4521; case 'ɵ': return this._4541;
		}
	}
	static _5821(_3642)
	{
		switch (_3642)
		{
			case this._4514: return 'i'; case this._4515: return 'e'; case this._4516: return 'ɛ'; case this._4517: return 'æ'; case this._4518: return 'a'; case this._4519: return 'y'; case this._4520: return 'ø'; case this._4521: return 'œ'; case this._4522: return 'ɶ'; case this._4523: return 'ɯ'; case this._4524: return 'ɤ'; case this._4525: return 'ʌ'; case this._4526: return 'ɑ'; case this._4527: return 'u'; case this._4528: return 'o'; case this._4529: return 'ɔ'; case this._4530: return 'ɒ'; case this._4531: return this._3649; case this._4532: return this._3861; case this._4533: return 'ä'; case this._4534: return 'ɪ'; case this._4535: return 'ɨ'; case this._4536: return 'ə'; case this._4537: return 'ɜ'; case this._4538: return 'ʊ'; case this._4539: return 'ɐ'; case this._4540: return 'ʋ'; case this._4521: return 'œ'; case this._4541: return 'ɵ';
		}
	}
	static _5822(_388)
	{
		return [this._4514, this._4515, this._4516, this._4517, this._4518, this._4519, this._4520, this._4521, this._4522, this._4523, this._4524, this._4525, this._4526, this._4527, this._4528, this._4529, this._4530, this._4531, this._4532, this._4533, this._4534, this._4535, this._4536, this._4537, this._4538, this._4539, this._4540, this._4521, this._4541].includes(_388);
	}
	static _5823(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4542; case 'e': return this._4543; case 'ɛ': return this._4544; case 'æ': return this._4545; case 'a': return this._4546; case 'y': return this._4547; case 'ø': return this._4548; case 'œ': return this._4549; case 'ɶ': return this._4550; case 'ɯ': return this._4551; case 'ɤ': return this._4552; case 'ʌ': return this._4553; case 'ɑ': return this._4554; case 'u': return this._4555; case 'o': return this._4556; case 'ɔ': return this._4557; case 'ɒ': return this._4558; case this._3649: return this._4559; case this._3861: return this._4560; case 'ä': return this._4561; case 'ɪ': return this._4562; case 'ɨ': return this._4563; case 'ə': return this._4564; case 'ɜ': return this._4565; case 'ʊ': return this._4566; case 'ɐ': return this._4567; case 'ʋ': return this._4568; case 'œ': return this._4549; case 'ɵ': return this._4569;
		}
	}
	static _5824(_3642)
	{
		switch (_3642)
		{
			case this._4542: return 'i'; case this._4543: return 'e'; case this._4544: return 'ɛ'; case this._4545: return 'æ'; case this._4546: return 'a'; case this._4547: return 'y'; case this._4548: return 'ø'; case this._4549: return 'œ'; case this._4550: return 'ɶ'; case this._4551: return 'ɯ'; case this._4552: return 'ɤ'; case this._4553: return 'ʌ'; case this._4554: return 'ɑ'; case this._4555: return 'u'; case this._4556: return 'o'; case this._4557: return 'ɔ'; case this._4558: return 'ɒ'; case this._4559: return this._3649; case this._4560: return this._3861; case this._4561: return 'ä'; case this._4562: return 'ɪ'; case this._4563: return 'ɨ'; case this._4564: return 'ə'; case this._4565: return 'ɜ'; case this._4566: return 'ʊ'; case this._4567: return 'ɐ'; case this._4568: return 'ʋ'; case this._4549: return 'œ'; case this._4569: return 'ɵ';
		}
	}
	static _5825(_388)
	{
		return [this._4542, this._4543, this._4544, this._4545, this._4546, this._4547, this._4548, this._4549, this._4550, this._4551, this._4552, this._4553, this._4554, this._4555, this._4556, this._4557, this._4558, this._4559, this._4560, this._4561, this._4562, this._4563, this._4564, this._4565, this._4566, this._4567, this._4568, this._4549, this._4569].includes(_388);
	}




	static _5826(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4570; case 'e': return this._4571; case 'ɛ': return this._4572; case 'æ': return this._4573; case 'a': return this._4574; case 'y': return this._4575; case 'ø': return this._4576; case 'œ': return this._4577; case 'ɶ': return this._4578; case 'ɯ': return this._4579; case 'ɤ': return this._4580; case 'ʌ': return this._4581; case 'ɑ': return this._4582; case 'u': return this._4583; case 'o': return this._4584; case 'ɔ': return this._4585; case 'ɒ': return this._4586; case this._3649: return this._4587; case this._3861: return this._4588; case 'ä': return this._4589; case 'ɪ': return this._4590; case 'ɨ': return this._4591; case 'ə': return this._4592; case 'ɜ': return this._4593; case 'ʊ': return this._4594; case 'ɐ': return this._4595; case 'œ': return this._4577; case 'ɵ': return this._4596;
		}
	}
	static _5827(_388)
	{
		return [this._4570, this._4571, this._4572, this._4573, this._4574, this._4575, this._4576, this._4577, this._4578, this._4579, this._4580, this._4581, this._4582, this._4583, this._4584, this._4585, this._4586, this._4587, this._4588, this._4589, this._4590, this._4591, this._4592, this._4593, this._4594, this._4595, this._4577, this._4596].includes(_388);
	}

	static _5828(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4597; case 'e': return this._4598; case 'ɛ': return this._4599; case 'æ': return this._4600; case 'a': return this._4601; case 'y': return this._4602; case 'ø': return this._4603; case 'œ': return this._4604; case 'ɶ': return this._4605; case 'ɯ': return this._4606; case 'ɤ': return this._4607; case 'ʌ': return this._4608; case 'ɑ': return this._4609; case 'u': return this._4610; case 'o': return this._4611; case 'ɔ': return this._4612; case 'ɒ': return this._4613; case this._3649: return this._4614; case this._3861: return this._4615; case 'ä': return this._4616; case 'ɪ': return this._4617; case 'ɨ': return this._4618; case 'ə': return this._4619; case 'ɜ': return this._4620; case 'ʊ': return this._4621; case 'ɐ': return this._4622; case 'œ': return this._4604; case 'ɵ': return this._4623;
		}
	}
	static _5829(_3642)
	{
		switch (_3642)
		{
			case this._4597: return 'i'; case this._4598: return 'e'; case this._4599: return 'ɛ'; case this._4600: return 'æ'; case this._4601: return 'a'; case this._4602: return 'y'; case this._4603: return 'ø'; case this._4604: return 'œ'; case this._4605: return 'ɶ'; case this._4606: return 'ɯ'; case this._4607: return 'ɤ'; case this._4608: return 'ʌ'; case this._4609: return 'ɑ'; case this._4610: return 'u'; case this._4611: return 'o'; case this._4612: return 'ɔ'; case this._4613: return 'ɒ'; case this._4614: return this._3649; case this._4615: return this._3861; case this._4616: return 'ä'; case this._4617: return 'ɪ'; case this._4618: return 'ɨ'; case this._4619: return 'ə'; case this._4620: return 'ɜ'; case this._4621: return 'ʊ'; case this._4622: return 'ɐ'; case this._4604: return 'œ'; case this._4623: return 'ɵ';
		}
	}
	static _5830(_388)
	{
		return [this._4597, this._4598, this._4599, this._4600, this._4601, this._4602, this._4603, this._4604, this._4605, this._4606, this._4607, this._4608, this._4609, this._4610, this._4611, this._4612, this._4613, this._4614, this._4615, this._4616, this._4617, this._4618, this._4619, this._4620, this._4621, this._4622, this._4604, this._4623].includes(_388);
	}
	static _5831(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4678; case 'e': return this._4679; case 'ɛ': return this._4680; case 'æ': return this._4681; case 'a': return this._4682; case 'y': return this._4683; case 'ø': return this._4684; case 'œ': return this._4685; case 'ɶ': return this._4686; case 'ɯ': return this._4687; case 'ɤ': return this._4688; case 'ʌ': return this._4689; case 'ɑ': return this._4690; case 'u': return this._4691; case 'o': return this._4692; case 'ɔ': return this._4693; case 'ɒ': return this._4694; case this._3649: return this._4695; case this._3861: return this._4696; case 'ä': return this._4697; case 'ɪ': return this._4698; case 'ɨ': return this._4699; case 'ə': return this._4700; case 'ɜ': return this._4701; case 'ʊ': return this._4702; case 'ɐ': return this._4703; case 'œ': return this._4685; case 'ɵ': return this._4704;
		}
	}
	static _5832(_3642)
	{
		switch (_3642)
		{
			case this._4678: return 'i'; case this._4679: return 'e'; case this._4680: return 'ɛ'; case this._4681: return 'æ'; case this._4682: return 'a'; case this._4683: return 'y'; case this._4684: return 'ø'; case this._4685: return 'œ'; case this._4686: return 'ɶ'; case this._4687: return 'ɯ'; case this._4688: return 'ɤ'; case this._4689: return 'ʌ'; case this._4690: return 'ɑ'; case this._4691: return 'u'; case this._4692: return 'o'; case this._4693: return 'ɔ'; case this._4694: return 'ɒ'; case this._4695: return this._3649; case this._4696: return this._3861; case this._4697: return 'ä'; case this._4698: return 'ɪ'; case this._4699: return 'ɨ'; case this._4700: return 'ə'; case this._4701: return 'ɜ'; case this._4702: return 'ʊ'; case this._4703: return 'ɐ'; case this._4685: return 'œ'; case this._4704: return 'ɵ';
		}
	}
	static _3622(_388)
	{
		return [this._4678, this._4679, this._4680, this._4681, this._4682, this._4683, this._4684, this._4685, this._4686, this._4687, this._4688, this._4689, this._4690, this._4691, this._4692, this._4693, this._4694, this._4695, this._4696, this._4697, this._4698, this._4699, this._4700, this._4701, this._4702, this._4703, this._4685, this._4704].includes(_388);
	}
	static _5833(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4624; case 'e': return this._4625; case 'ɛ': return this._4626; case 'æ': return this._4627; case 'a': return this._4628; case 'y': return this._4629; case 'ø': return this._4630; case 'œ': return this._4631; case 'ɶ': return this._4632; case 'ɯ': return this._4633; case 'ɤ': return this._4634; case 'ʌ': return this._4635; case 'ɑ': return this._4636; case 'u': return this._4637; case 'o': return this._4638; case 'ɔ': return this._4639; case 'ɒ': return this._4640; case this._3649: return this._4641; case this._3861: return this._4642; case 'ä': return this._4643; case 'ɪ': return this._4644; case 'ɨ': return this._4645; case 'ə': return this._4646; case 'ɜ': return this._4647; case 'ʊ': return this._4648; case 'ɐ': return this._4649; case 'œ': return this._4631; case 'ɵ': return this._4650;
		}
	}
	static _5834(_3642)
	{
		switch (_3642)
		{
			case this._4624: return 'i'; case this._4625: return 'e'; case this._4626: return 'ɛ'; case this._4627: return 'æ'; case this._4628: return 'a'; case this._4629: return 'y'; case this._4630: return 'ø'; case this._4631: return 'œ'; case this._4632: return 'ɶ'; case this._4633: return 'ɯ'; case this._4634: return 'ɤ'; case this._4635: return 'ʌ'; case this._4636: return 'ɑ'; case this._4637: return 'u'; case this._4638: return 'o'; case this._4639: return 'ɔ'; case this._4640: return 'ɒ'; case this._4641: return this._3649; case this._4642: return this._3861; case this._4643: return 'ä'; case this._4644: return 'ɪ'; case this._4645: return 'ɨ'; case this._4646: return 'ə'; case this._4647: return 'ɜ'; case this._4648: return 'ʊ'; case this._4649: return 'ɐ'; case this._4631: return 'œ'; case this._4650: return 'ɵ';
		}
	}
	static _5835(_388)
	{
		return [this._4624, this._4625, this._4626, this._4627, this._4628, this._4629, this._4630, this._4631, this._4632, this._4633, this._4634, this._4635, this._4636, this._4637, this._4638, this._4639, this._4640, this._4641, this._4642, this._4643, this._4644, this._4645, this._4646, this._4647, this._4648, this._4649, this._4631, this._4650].includes(_388);
	}
	static _5836(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4651; case 'e': return this._4652; case 'ɛ': return this._4653; case 'æ': return this._4654; case 'a': return this._4655; case 'y': return this._4656; case 'ø': return this._4657; case 'œ': return this._4658; case 'ɶ': return this._4659; case 'ɯ': return this._4660; case 'ɤ': return this._4661; case 'ʌ': return this._4662; case 'ɑ': return this._4663; case 'u': return this._4664; case 'o': return this._4665; case 'ɔ': return this._4666; case 'ɒ': return this._4667; case this._3649: return this._4668; case this._3861: return this._4669; case 'ä': return this._4670; case 'ɪ': return this._4671; case 'ɨ': return this._4672; case 'ə': return this._4673; case 'ɜ': return this._4674; case 'ʊ': return this._4675; case 'ɐ': return this._4676; case 'œ': return this._4658; case 'ɵ': return this._4677;
		}
	}
	static _5837(_3642)
	{
		switch (_3642)
		{
			case this._4651: return 'i'; case this._4652: return 'e'; case this._4653: return 'ɛ'; case this._4654: return 'æ'; case this._4655: return 'a'; case this._4656: return 'y'; case this._4657: return 'ø'; case this._4658: return 'œ'; case this._4659: return 'ɶ'; case this._4660: return 'ɯ'; case this._4661: return 'ɤ'; case this._4662: return 'ʌ'; case this._4663: return 'ɑ'; case this._4664: return 'u'; case this._4665: return 'o'; case this._4666: return 'ɔ'; case this._4667: return 'ɒ'; case this._4668: return this._3649; case this._4669: return this._3861; case this._4670: return 'ä'; case this._4671: return 'ɪ'; case this._4672: return 'ɨ'; case this._4673: return 'ə'; case this._4674: return 'ɜ'; case this._4675: return 'ʊ'; case this._4676: return 'ɐ'; case this._4658: return 'œ'; case this._4677: return 'ɵ';
		}
	}
	static _5838(_388)
	{
		return [this._4651, this._4652, this._4653, this._4654, this._4655, this._4656, this._4657, this._4658, this._4659, this._4660, this._4661, this._4662, this._4663, this._4664, this._4665, this._4666, this._4667, this._4668, this._4669, this._4670, this._4671, this._4672, this._4673, this._4674, this._4675, this._4676, this._4658, this._4677].includes(_388);
	}


	static _5839(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4705; case 'e': return this._4706; case 'ɛ': return this._4707; case 'æ': return this._4708; case 'a': return this._4709; case 'y': return this._4710; case 'ø': return this._4711; case 'œ': return this._4712; case 'ɶ': return this._4713; case 'ɯ': return this._4714; case 'ɤ': return this._4715; case 'ʌ': return this._4716; case 'ɑ': return this._4717; case 'u': return this._4718; case 'o': return this._4719; case 'ɔ': return this._4720; case 'ɒ': return this._4721; case this._3649: return this._4722; case this._3861: return this._4723; case 'ä': return this._4724; case 'ɪ': return this._4725; case 'ɨ': return this._4726; case 'ə': return this._4727; case 'ɜ': return this._4728; case 'ʊ': return this._4729; case 'ɐ': return this._4730; case 'œ': return this._4712; case 'ɵ': return this._4731;
		}
	}
	static _5840(_388)
	{
		return [this._4705, this._4706, this._4707, this._4708, this._4709, this._4710, this._4711, this._4712, this._4713, this._4714, this._4715, this._4716, this._4717, this._4718, this._4719, this._4720, this._4721, this._4722, this._4723, this._4724, this._4725, this._4726, this._4727, this._4728, this._4729, this._4730, this._4712, this._4731].includes(_388);
	}

	static _5841(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4732; case 'e': return this._4733; case 'ɛ': return this._4734; case 'æ': return this._4735; case 'a': return this._4736; case 'y': return this._4737; case 'ø': return this._4738; case 'œ': return this._4739; case 'ɶ': return this._4740; case 'ɯ': return this._4741; case 'ɤ': return this._4742; case 'ʌ': return this._4743; case 'ɑ': return this._4744; case 'u': return this._4745; case 'o': return this._4746; case 'ɔ': return this._4747; case 'ɒ': return this._4748; case this._3649: return this._4749; case this._3861: return this._4750; case 'ä': return this._4751; case 'ɪ': return this._4752; case 'ɨ': return this._4753; case 'ə': return this._4754; case 'ɜ': return this._4755; case 'ʊ': return this._4756; case 'ɐ': return this._4757; case 'œ': return this._4739; case 'ɵ': return this._4758;
		}
	}
	static _5842(_3642)
	{
		switch (_3642)
		{
			case this._4732: return 'i'; case this._4733: return 'e'; case this._4734: return 'ɛ'; case this._4735: return 'æ'; case this._4736: return 'a'; case this._4737: return 'y'; case this._4738: return 'ø'; case this._4739: return 'œ'; case this._4740: return 'ɶ'; case this._4741: return 'ɯ'; case this._4742: return 'ɤ'; case this._4743: return 'ʌ'; case this._4744: return 'ɑ'; case this._4745: return 'u'; case this._4746: return 'o'; case this._4747: return 'ɔ'; case this._4748: return 'ɒ'; case this._4749: return this._3649; case this._4750: return this._3861; case this._4751: return 'ä'; case this._4752: return 'ɪ'; case this._4753: return 'ɨ'; case this._4754: return 'ə'; case this._4755: return 'ɜ'; case this._4756: return 'ʊ'; case this._4757: return 'ɐ'; case this._4739: return 'œ'; case this._4758: return 'ɵ';
		}
	}
	static _5843(_388)
	{
		return [this._4732, this._4733, this._4734, this._4735, this._4736, this._4737, this._4738, this._4739, this._4740, this._4741, this._4742, this._4743, this._4744, this._4745, this._4746, this._4747, this._4748, this._4749, this._4750, this._4751, this._4752, this._4753, this._4754, this._4755, this._4756, this._4757, this._4739, this._4758].includes(_388);
	}

	static _5844(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4813; case 'e': return this._4814; case 'ɛ': return this._4815; case 'æ': return this._4816; case 'a': return this._4817; case 'y': return this._4818; case 'ø': return this._4819; case 'œ': return this._4820; case 'ɶ': return this._4821; case 'ɯ': return this._4822; case 'ɤ': return this._4823; case 'ʌ': return this._4824; case 'ɑ': return this._4825; case 'u': return this._4826; case 'o': return this._4827; case 'ɔ': return this._4828; case 'ɒ': return this._4829; case this._3649: return this._4830; case this._3861: return this._4831; case 'ä': return this._4832; case 'ɪ': return this._4833; case 'ɨ': return this._4834; case 'ə': return this._4835; case 'ɜ': return this._4836; case 'ʊ': return this._4837; case 'ɐ': return this._4838; case 'œ': return this._4820; case 'ɵ': return this._4839;
		}
	}
	static _5845(_3642)
	{
		switch (_3642)
		{
			case this._4813: return 'i'; case this._4814: return 'e'; case this._4815: return 'ɛ'; case this._4816: return 'æ'; case this._4817: return 'a'; case this._4818: return 'y'; case this._4819: return 'ø'; case this._4820: return 'œ'; case this._4821: return 'ɶ'; case this._4822: return 'ɯ'; case this._4823: return 'ɤ'; case this._4824: return 'ʌ'; case this._4825: return 'ɑ'; case this._4826: return 'u'; case this._4827: return 'o'; case this._4828: return 'ɔ'; case this._4829: return 'ɒ'; case this._4830: return this._3649; case this._4831: return this._3861; case this._4832: return 'ä'; case this._4833: return 'ɪ'; case this._4834: return 'ɨ'; case this._4835: return 'ə'; case this._4836: return 'ɜ'; case this._4837: return 'ʊ'; case this._4838: return 'ɐ'; case this._4820: return 'œ'; case this._4839: return 'ɵ';
		}
	}
	static _3623(_388)
	{
		return [this._4813, this._4814, this._4815, this._4816, this._4817, this._4818, this._4819, this._4820, this._4821, this._4822, this._4823, this._4824, this._4825, this._4826, this._4827, this._4828, this._4829, this._4830, this._4831, this._4832, this._4833, this._4834, this._4835, this._4836, this._4837, this._4838, this._4820, this._4839].includes(_388);
	}
	static _5846(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4759; case 'e': return this._4760; case 'ɛ': return this._4761; case 'æ': return this._4762; case 'a': return this._4763; case 'y': return this._4764; case 'ø': return this._4765; case 'œ': return this._4766; case 'ɶ': return this._4767; case 'ɯ': return this._4768; case 'ɤ': return this._4769; case 'ʌ': return this._4770; case 'ɑ': return this._4771; case 'u': return this._4772; case 'o': return this._4773; case 'ɔ': return this._4774; case 'ɒ': return this._4775; case this._3649: return this._4776; case this._3861: return this._4777; case 'ä': return this._4778; case 'ɪ': return this._4779; case 'ɨ': return this._4780; case 'ə': return this._4781; case 'ɜ': return this._4782; case 'ʊ': return this._4783; case 'ɐ': return this._4784; case 'œ': return this._4766; case 'ɵ': return this._4785;
		}
	}
	static _5847(_3642)
	{
		switch (_3642)
		{
			case this._4759: return 'i'; case this._4760: return 'e'; case this._4761: return 'ɛ'; case this._4762: return 'æ'; case this._4763: return 'a'; case this._4764: return 'y'; case this._4765: return 'ø'; case this._4766: return 'œ'; case this._4767: return 'ɶ'; case this._4768: return 'ɯ'; case this._4769: return 'ɤ'; case this._4770: return 'ʌ'; case this._4771: return 'ɑ'; case this._4772: return 'u'; case this._4773: return 'o'; case this._4774: return 'ɔ'; case this._4775: return 'ɒ'; case this._4776: return this._3649; case this._4777: return this._3861; case this._4778: return 'ä'; case this._4779: return 'ɪ'; case this._4780: return 'ɨ'; case this._4781: return 'ə'; case this._4782: return 'ɜ'; case this._4783: return 'ʊ'; case this._4784: return 'ɐ'; case this._4766: return 'œ'; case this._4785: return 'ɵ';
		}
	}
	static _5848(_388)
	{
		return [this._4759, this._4760, this._4761, this._4762, this._4763, this._4764, this._4765, this._4766, this._4767, this._4768, this._4769, this._4770, this._4771, this._4772, this._4773, this._4774, this._4775, this._4776, this._4777, this._4778, this._4779, this._4780, this._4781, this._4782, this._4783, this._4784, this._4766, this._4785].includes(_388);
	}
	static _5849(_3642)
	{
		switch (_3642)
		{
			case 'i': return this._4786; case 'e': return this._4787; case 'ɛ': return this._4788; case 'æ': return this._4789; case 'a': return this._4790; case 'y': return this._4791; case 'ø': return this._4792; case 'œ': return this._4793; case 'ɶ': return this._4794; case 'ɯ': return this._4795; case 'ɤ': return this._4796; case 'ʌ': return this._4797; case 'ɑ': return this._4798; case 'u': return this._4799; case 'o': return this._4800; case 'ɔ': return this._4801; case 'ɒ': return this._4802; case this._3649: return this._4803; case this._3861: return this._4804; case 'ä': return this._4805; case 'ɪ': return this._4806; case 'ɨ': return this._4807; case 'ə': return this._4808; case 'ɜ': return this._4809; case 'ʊ': return this._4810; case 'ɐ': return this._4811; case 'œ': return this._4793; case 'ɵ': return this._4812;
		}
	}
	static _5850(_3642)
	{
		switch (_3642)
		{
			case this._4786: return 'i'; case this._4787: return 'e'; case this._4788: return 'ɛ'; case this._4789: return 'æ'; case this._4790: return 'a'; case this._4791: return 'y'; case this._4792: return 'ø'; case this._4793: return 'œ'; case this._4794: return 'ɶ'; case this._4795: return 'ɯ'; case this._4796: return 'ɤ'; case this._4797: return 'ʌ'; case this._4798: return 'ɑ'; case this._4799: return 'u'; case this._4800: return 'o'; case this._4801: return 'ɔ'; case this._4802: return 'ɒ'; case this._4803: return this._3649; case this._4804: return this._3861; case this._4805: return 'ä'; case this._4806: return 'ɪ'; case this._4807: return 'ɨ'; case this._4808: return 'ə'; case this._4809: return 'ɜ'; case this._4810: return 'ʊ'; case this._4811: return 'ɐ'; case this._4793: return 'œ'; case this._4812: return 'ɵ';
		}
	}
	static _5851(_388)
	{
		return [this._4786, this._4787, this._4788, this._4789, this._4790, this._4791, this._4792, this._4793, this._4794, this._4795, this._4796, this._4797, this._4798, this._4799, this._4800, this._4801, this._4802, this._4803, this._4804, this._4805, this._4806, this._4807, this._4808, this._4809, this._4810, this._4811, this._4793, this._4812].includes(_388);
	}
	

	static _3644(_2165)
	{
		return this._5852(_2165)._3859 == "普通声带音";
	}
	static _5421(_2165)
	{
		if (this._5428(_2165))
			return true;
		if (this._5431(_2165))
		{
			if (this._3620(_2165))
				return false;
			return true;
		}
		if (this._5432(_2165))
			return true;
		return false;
	}
	static _2585(_360)
	{
		let _3779;
		_3779 = _360._2174;
		if (_3779.length <= 0)
			return false;
		return this._5428(_3779);
	}
	static _5853(_2512, _1051)
	{
		if (_2167._2585(_2512[_1051]._2586))
			return 0.09375 * 0.21;
		return 0.09375;
	}
	static _5854(_2512, _1051)
	{
		return 0.09375;
	}
	static _5427(_388)
	{
		
		
		
		
		_388 = _388.replaceAll("t͡", "t");
		_388 = _388.replaceAll("d͡", "d");
		_388 = _388.replaceAll("ɡ", "g");

		_388 = _388.replaceAll("tɹ̥ʷʰ", this._3818);

		_388 = _388.replaceAll("tɹ̥ʷ", this._3819);

		_388 = _388.replaceAll("dɹʷ", this._3865);
		_388 = _388.replaceAll("tʂʰ", this._3885);
		_388 = _388.replaceAll("tsʰ", this._3824);
		_388 = _388.replaceAll("tʃʰ", this._3825);
		_388 = _388.replaceAll("tɕʰ", this._3702);


		_388 = _388.replaceAll("pʰ", this._3821);
		_388 = _388.replaceAll("tʰ", this._3822);
		_388 = _388.replaceAll("kʰ", this._3823);
		_388 = _388.replaceAll("ʦʰ", this._3824);
		_388 = _388.replaceAll("ʧʰ", this._3825);
		_388 = _388.replaceAll("ʨʰ", this._3702);
		_388 = _388.replaceAll("dz", "ʣ");
		_388 = _388.replaceAll("ts", "ʦ");
		_388 = _388.replaceAll("dʒ", "ʤ");
		_388 = _388.replaceAll("tʃ", "ʧ");
		_388 = _388.replaceAll("tɕ", "ʨ");
		_388 = _388.replaceAll("dz", "ʣ");
		_388 = _388.replaceAll("tʂ", this._3866);
		_388 = _388.replaceAll("dʐ", this._3867);

		_388 = _388.replaceAll("ɹʷ", this._3820);
		_388 = _388.replaceAll("kʲ", this._5855);
		_388 = _388.replaceAll("çʲ", this._5856);
		_388 = _388.replaceAll("mʲ", this._5857);
		_388 = _388.replaceAll("ɾʲ", this._5858);
		_388 = _388.replaceAll("gʲ", this._5859);
		_388 = _388.replaceAll("bʲ", this._5860);
		_388 = _388.replaceAll("pʲ", this._5861);
		_388 = _388.replaceAll("ɰᵝ", this._5862);
		_388 = _388.replaceAll("zʷ", this._3872);
		_388 = _388.replaceAll("ʐʷ", this._3874);
		_388 = _388.replaceAll("sʷ", this._3876);
		_388 = _388.replaceAll("ʂʷ", this._3877);
		_388 = _388.replaceAll("θʷ", this._3878);
		_388 = _388.replaceAll("ðʷ", this._3879);
		_388 = _388.replaceAll("ʃʷ", this._3880);
		_388 = _388.replaceAll("ʒʷ", this._3881);


		_388 = _388.replaceAll(this._5863 + "ʰ", this._3825);
		_388 = _388.replaceAll(this._5864 + "ʰ", this._3702);
		_388 = _388.replaceAll(this._3866 + "ʰ", this._3885);
		_388 = _388.replaceAll(this._3819 + "ʰ", this._3818);




		_388 = _388.replaceAll("e̞", this._3861);
		_388 = _388.replaceAll("o̞", this._3649);


		_388 = _388.replaceAll("ərr", this._3886);
		_388 = _388.replaceAll("ər", this._3887);
		_388 = _388.replaceAll("ɚ", this._3887);
		_388 = _388.replaceAll("ir", this._3888);
		_388 = _388.replaceAll("ɯr", this._3889);
		_388 = _388.replaceAll("ɛr", this._3890);
		_388 = _388.replaceAll("ar", this._3891);
		_388 = _388.replaceAll("er", this._3892);
		_388 = _388.replaceAll("or", this._3893);
		_388 = _388.replaceAll("ur", this._3894);
		_388 = _388.replaceAll("ær", this._3895);
		_388 = _388.replaceAll("ør", this._3896);
		_388 = _388.replaceAll("œr", this._3897);
		_388 = _388.replaceAll("ɔr", this._3898);
		_388 = _388.replaceAll("ɜr", this._3899);
		_388 = _388.replaceAll("ɝ", this._3899);
		_388 = _388.replaceAll("ʌr", this._3900);
		_388 = _388.replaceAll("ɒr", this._3901);
		_388 = _388.replaceAll("ɤr", this._3902);
		_388 = _388.replaceAll("ɶr", this._3903);
		_388 = _388.replaceAll("ɑr", this._3904);

		_388 = _388.replaceAll("ѣ", this._3862);
		_388 = _388.replaceAll("𝓭", this._3863);
		_388 = _388.replaceAll("𝓰", this._3864);

		_388 = _388.replaceAll("𓍱",this._2171);
		return _388;
	}
	static _2168(_388)
	{
		
		
		
		
		_388 = _388.replaceAll("礎", "tɹ̥ʷ");
		_388 = _388.replaceAll("駐", "dɹʷ");
		_388 = _388.replaceAll("馳", "tʂ");
		_388 = _388.replaceAll("銍", "dʐ");
		_388 = _388.replaceAll("氜", "ɹ̥");
		_388 = _388.replaceAll("囸", "ɾ̥");
		_388 = _388.replaceAll("縟", "ɹʷ");
		_388 = _388.replaceAll("馹", "ɹ̥ʷ");
		_388 = _388.replaceAll("_9827", "kʲ");
		_388 = _388.replaceAll("_9828", "çʲ");
		_388 = _388.replaceAll("_9829", "mʲ");
		_388 = _388.replaceAll("_9830", "ɾʲ");
		_388 = _388.replaceAll("_9831", "gʲ");
		_388 = _388.replaceAll("_9832", "bʲ");
		_388 = _388.replaceAll("_9833", "pʲ");
		_388 = _388.replaceAll("_9834", "ɰᵝ");
		_388 = _388.replaceAll("鏷", "pʰ");
		_388 = _388.replaceAll("鵜", "tʰ");
		_388 = _388.replaceAll("錁", "kʰ");
		_388 = _388.replaceAll("嬨", "ʦʰ");
		_388 = _388.replaceAll("啓", "ʧʰ");
		_388 = _388.replaceAll("䓫", "ʨʰ");
		_388 = _388.replaceAll("黜", "tɹ̥ʷʰ");
		_388 = _388.replaceAll("嗤", "tʂʰ");
		_388 = _388.replaceAll("皑", "e̞");
		_388 = _388.replaceAll("嗷", "o̞");
		_388 = _388.replaceAll(this._3703, "ʨʷʰ");
		_388 = _388.replaceAll(this._3704 , "ʨʷ");
		_388 = _388.replaceAll(this._3705 , "ʥʷ");
		_388 = _388.replaceAll(this._3706 , "ɕʷ");
		_388 = _388.replaceAll(this._3707,  "ʑʷ");
		_388 = _388.replaceAll(this._3706, "ɕʷ");
		
		_388 = _388.replaceAll("鉺", "ər");
		_388 = _388.replaceAll("諤", "ər");
		_388 = _388.replaceAll("簃", "ir");
		_388 = _388.replaceAll("鹉", "ɯr");
		_388 = _388.replaceAll("锿", "ɛr");
		_388 = _388.replaceAll("錒", "ar");
		_388 = _388.replaceAll("霭", "er");
		_388 = _388.replaceAll("蜗", "or");
		_388 = _388.replaceAll("骛", "ur");
		_388 = _388.replaceAll("硙", "ær");
		_388 = _388.replaceAll("彧", "ør");
		_388 = _388.replaceAll("楰", "œr");
		_388 = _388.replaceAll("懊", "ɔr");
		_388 = _388.replaceAll("僾", "ɜr");
		_388 = _388.replaceAll("锕", "ʌr");
		_388 = _388.replaceAll("遨", "ɒr");
		_388 = _388.replaceAll("噁", "ɤr");
		_388 = _388.replaceAll("屿", "ɶr");
		_388 = _388.replaceAll("阿", "ɑr");
		_388 = _388.replaceAll("桲", "ѣ");
		_388 = _388.replaceAll("棏", "𝓭");
		_388 = _388.replaceAll("戨", "𝓰");
		_388 = _388.replaceAll(this._2171, "𓍱");
		return _388;
	}
	static _5865;
	static _5866(_3786)
	{
		function _5867(_3786, _1665, _3859)
		{
			let _5868;
			_5868 = _2167._5866(_3786);
			let _1650 = new Object();
			for (let key in _5868)
				_1650[key] = _5868[key];
			if (_1665)
				_1650._1665 = _1665;
			if (_3859)
				_1650._3859 = _3859;
			return _1650;
		}
		if (this._5486(_3786) && _3786 != 'h')
			return this._5866('h');
		if (this._5516(_3786) && _3786 != 'x')
			return this._5866('x');
		if (_3786 == this._3707)
			return _5867('ʑ', 'ʑʷ');
		if (_3786 == this._3706)
			return _5867('ɕ', 'ɕʷ');
		if (this._5521(_3786) && _3786 != 'ɕ')
			return this._5866('ɕ');
		if (this._5557(_3786) && _3786 != 'l')
			return this._5866('l');
		if (this._5529(_3786) && _3786 != 'ɺ')
			return this._5866('ɺ');
		if (this._5560(_3786) && _3786 != 'n')
			return this._5866('n');
		if (this._5565(_3786) && _3786 != 'm')
			return this._5866('m');
		if (this._5552(_3786))
		{
			let _3642;
			_3642 = this._5554(_3786);
			let _1650 = _5867(_3642);
			if (_3786 == _2167._3886)
				_1650._1665 = "ɚ";
			else if (_3786 == _2167._3887)
				_1650._1665 = "ɚ";
			else if (_3786 == _2167._3899)
				_1650._1665 = "ɝ";
			else
				_1650._1665 += "ɹ";
			return _1650;
		}
		if (_3786 == 'ɺ')
			return _5867('l', "ɺ");
		if (_3786 == this._3872)
			return _5867('z', "zʷ");
		if (_3786 == this._3874)
			return _5867('ʐ', "ʐʷ");
		if (_3786 == this._3876)
			return _5867('s', "sʷ");
		if (_3786 == this._3877)
			return _5867('ʂ', "ʂʷ");
		if (_3786 == this._3878)
			return _5867('θ', "θʷ");
		if (_3786 == this._3879)
			return _5867('ð', "ðʷ");
		if (_3786 == this._3880)
			return _5867('ʃ', "ʃʷ");
		if (_3786 == this._3881)
			return _5867('ʒ', "ʒʷ");
		if (_3786 == 'ᵭ')
			return _5867('ð', "ᵭ", "普通声带音");
		if (_3786 == this._3860 || _3786 == this._3873)
		{
			let _1650 = _5867('z');
			if (_3786 == this._3860)
				_1650._1665 = "𝓏";
			else
				_1650._1665 = "𝓏ʷ";
			_1650._3859 = "普通声带音";
			return _1650;
		}
		if (_3786 == 'Ȝ')
			return _5867('ʒ', "Ȝ", "普通声带音");
		if (_3786 == 'ɀ' || _3786 == this._3875)
		{
			let _1650 = _5867('ʐ');
			if (_3786 == 'ɀ')
				_1650._1665 = "ɀ";
			else
				_1650._1665 = "ɀʷ";
			_1650._3859 = "普通声带音";
			return _1650;
		}
		if (_3786 == 'ر' || _3786 == this._3882)
		{
			let _1650 = _5867('ɹ');
			if (_3786 == 'ر')
				_1650._1665 = "ر";
			else
				_1650._1665 = "رʷ";
			_1650._3859 = "普通声带音";
			return _1650;
		}
		if (_3786 == 'ᵭ' || _3786 == this._3883)
		{
			let _1650 = _5867('ð');
			if (_3786 == 'ᵭ')
				_1650._1665 = "ᵭ";
			else
				_1650._1665 = "ᵭʷ";
			_1650._3859 = "普通声带音";
			return _1650;
		}
		if (_3786 == 'Ȝ' || _3786 == this._3884)
		{
			let _1650 = _5867('ʒ');
			if (_3786 == 'Ȝ')
				_1650._1665 = "Ȝ";
			else
				_1650._1665 = "Ȝʷ";
			_1650._3859 = "普通声带音";
			return _1650;
		}
		if (this._5448(_3786))
			return _5867(_2167._3820);
		if (this._5449(_3786))
			return _5867(_2167._3882);

		if (_3786 == this._4032)
			return this._5866('m');
		if (_3786 == this._4033)
			return this._5866('n');
		if (_3786 == this._3641)
			return this._5866('ŋ');
		if (this._5437(_3786))
			return _5867('m', "𝔪");
		if (this._5436(_3786))
			return _5867('n', "ᵰ");
		if (this._5435(_3786))
			return _5867('n', "ռ");
		if (this._5561(_3786))
		{
			let _3642;
			_3642 = this._5562(_3786);
			return _5867(_3642, "𝓃");
		}
		
		
		
		
		
		
		if (this._5581(_3786) || this._5582(_3786))
		{
			let _1650 = _5867('p');
			if (this._5581(_3786))
				_1650._1665 = "𝓅";
			if (this._5582(_3786))
				_1650._1665 = "𝑝";
			return _1650;
		}
		if (this._5583(_3786))
		{
			let _3642;
			_3642 = this._5580(_3786);
			return _5867(_3642, "𝖕", "爆破声带音");
        }
		if (this._5588(_3786) || this._5589(_3786))
		{
			let _1650 = _5867('t');
			if (this._5588(_3786))
				_1650._1665 = "𝓉";
			if (this._5589(_3786))
				_1650._1665 = "𝑡";
			return _1650;
		}
		if (this._5590(_3786))
		{
			let _3642;
			_3642 = this._5587(_3786);
			return _5867(_3642, "𝖙", "爆破声带音");
		}
		if (this._5595(_3786) || this._5596(_3786))
		{
			let _1650 = _5867('k');
			if (this._5595(_3786))
				_1650._1665 = "𝓀";
			if (this._5596(_3786))
				_1650._1665 = "𝑘";
			return _1650;
		}
		if (this._5597(_3786))
		{
			let _3642;
			_3642 = this._5594(_3786);
			return _5867(_3642, "𝛋", "爆破声带音");
		}

		if (this._5602(_3786) || this._5603(_3786))
		{
			let _1650 = _5867('k');
			if (this._5602(_3786))
				_1650._1665 = "𝒽";
			if (this._5603(_3786))
				_1650._1665 = "𝘩";
			_1650._3859 = "清摩擦音";
			return _1650;
		}
		if (this._5604(_3786))
		{
			let _3642;
			_3642 = this._5601(_3786);
			return _5867(_3642, "𝒉", "浊辅音");
		}


		if (this._5609(_3786) || this._5610(_3786))
		{
			let _1650 = _5867('k');
			if (this._5609(_3786))
				_1650._1665 = "𝓍";
			if (this._5610(_3786))
				_1650._1665 = "𝘹";
			_1650._3859 = "清摩擦音";
			return _1650;
		}
		if (this._5611(_3786))
		{
			let _3642;
			_3642 = this._5608(_3786);
			return _5867(_3642, "𝖝", "浊辅音");
		}
		if (this._5530(_3786))
		{
			let _3642;
			_3642 = this._5613(_3786);
			return _5867(_3642, "𝓿", "浊辅音");
		}
		if (this._5616(_3786))
		{
			let _3642;
			_3642 = this._5615(_3786);
			return _5867(_3642, "𝓋", "清摩擦音");
		}

		if (this._5623(_3786))
			return _5867("ʦ", "𝑡s", "清摩擦音");
		if (this._5626(_3786))
			return _5867("ʦ", "𝓉s", "清摩擦音");
		if (this._5629(_3786))
		{
			let _3642;
			_3642 = this._5628(_3786);
			return _5867(_3642, "𝖙s");
		}
		if (this._5659(_3786) || _3786 == this._5410)
			return _5867('ʧ', "𝑡ʃ", "清摩擦音");
		if (this._5689(_3786) || _3786 == this._5411)
			return _5867('ʧ', "𝓉ʃ", "清摩擦音");
		if (this._5719(_3786) || _3786 == this._5412)
			return _5867('ʒ', "𝖙ʃ", "爆破声带音");
		if (this._5722(_3786))
			return _5867(_2167._3866, "𝑡ʂ", "清摩擦音");
		if (this._5725(_3786))
			return _5867(_2167._3866, "𝓉ʂ", "清摩擦音");
		if (this._5728(_3786))
		{
			let _3642;
			_3642 = this._5727(_3786);
			return _5867(_3642, "𝖙ʂ");
		}
		if (_3786 == this._5399)
			return _5867(_2167._3824, "𝓉ɹ̥ʷ");
		if (_3786 == this._5400)
			return _5867(_2167._3824, "𝑡ɹ̥ʷ");
		if (_3786 == this._5401)
			return _5867(_2167._3820, "𝖙ɹ̥ʷ");
		if (_3786 == this._5406)
			return _5867(_2167._3702, "𝑡ɕ", "清摩擦音");
		if (_3786 == this._5407)
			return _5867(_2167._3702, "𝑡ɕʷ", "清摩擦音");
		if (_3786 == this._5404)
			return _5867(_2167._3702, "𝓉ɕ", "清摩擦音");
		if (_3786 == this._5405)
			return _5867(_2167._3702, "𝓉ɕʷ", "清摩擦音");
		if (_3786 == this._5408)
			return _5867('ʑ', "𝖙ɕ", "爆破声带音");
		if (_3786 == this._5409)
			return _5867('ʑ', "𝖙ɕʷ", "爆破声带音");
		if (this._5731(_3786))
		{
			let _3642;
			_3642 = this._5730(_3786);
			return _5867(_3642, "𝒹z", "清摩擦音");
		}
		if (this._5734(_3786))
		{
			let _3642;
			_3642 = this._5733(_3786);
			return _5867(_3642, "𝒅z", "爆破声带音");
		}
		if (_3786 == this._5402)
			return _5867(_2167._3819, "𝒹ɹʷ", "清摩擦音");
		if (_3786 == this._5403)
			return _5867(_2167._3865, "𝒅ɹʷ", "爆破声带音");
		if (this._5737(_3786))
		{
			let _3642;
			_3642 = this._5736(_3786);
			return _5867(_3642, "𝒹ʐ", "清摩擦音");
		}
		if (this._5740(_3786))
		{
			let _3642;
			_3642 = this._5739(_3786);
			return _5867(_3642, "𝒅ʐ", "爆破声带音");
		}
		if (this._5770(_3786) || _3786 == this._5413)
			return _5867('ʤ', "𝒹ʒ", "清摩擦音");
		if (this._5800(_3786))
		{
			let _3642;
			_3642 = this._5799(_3786);
			return _5867(_3642, "𝒅ʒ", "爆破声带音");
		}
		if (_3786 == this._5414)
			return _5867("ʒ", "𝒅ʒ", "爆破声带音");
		if (_3786 == this._5395)
			return _5867('ʥ', "𝒹ʑ", "清摩擦音");
		if ( _3786 == this._5396)
			return _5867('ʥ', "𝒹ʑʷ", "清摩擦音");
		if (_3786 == this._5397)
			return _5867('i', "𝒅ʑ", "爆破声带音");
		if (_3786 == this._5398)
			return _5867('y', "𝒅ʑʷ", "爆破声带音");

		if (_3786 == this._3703)
			return _5867(this._3702, "ʨʷʰ");
		if (_3786 == this._3704)
			return _5867('ʨ', "ʨʷ");
		if (_3786 == this._3705)
			return _5867('ʥ', "ʥʷ");
		if (_3786 == this._3706)
			return _5867('ɕ', "ɕʷ");
		if (_3786 == this._3707)
			return _5867('ʑ', "ʑʷ");


		if (this._5803(_3786))
			return _5867('b', "𝑏", "爆破清音");
		if (this._5806(_3786))
		{
			let _3642;
			_3642 = this._5805(_3786);
			return _5867(_3642, "𝖇", "爆破声带音");
		}
		if (this._3621(_3786))
		{
			let _3642;
			_3642 = this._5808(_3786);
			return _5867(_3642, "ƀ", "爆破声带音");
		}
		if (this._5811(_3786))
		{
			let _3642;
			_3642 = this._5810(_3786);
			return _5867(_3642, "𝕓", "_9755");
		}
		if (this._5814(_3786))
		{
			let _3642;
			_3642 = this._5813(_3786);
			return _5867(_3642, "𝒃", "_9755");
		}



		if (this._5816(_3786))
			return _5867('b', "𝑓", "清摩擦音");
		if (this._5819(_3786))
		{
			let _3642;
			_3642 = this._5818(_3786);
			return _5867(_3642, "ꬵ", "浊辅音");
		}
		if (this._5822(_3786))
		{
			let _3642;
			_3642 = this._5821(_3786);
			return _5867(_3642, "𝕗", "浊辅音过度到元音");
		}
		if (this._5825(_3786))
		{
			let _3642;
			_3642 = this._5824(_3786);
			return _5867(_3642, "𝙛", "浊辅音过度到元音");
		}



		if (this._5827(_3786))
			return _5867('d', "𝒹","爆破清音");
		if (this._5830(_3786))
		{
			let _3642;
			_3642 = this._5829(_3786);
			return _5867(_3642, "𝙙", "爆破声带音");
		}
		if (this._3622(_3786))
		{
			let _3642;
			_3642 = this._5832(_3786);
			return _5867(_3642, "đ", "爆破声带音");
		}
		if (this._5835(_3786))
		{
			let _3642;
			_3642 = this._5834(_3786);
			return _5867(_3642, "𝕕", "_9755");
		}
		if (this._5838(_3786))
		{
			let _3642;
			_3642 = this._5837(_3786);
			return _5867(_3642, "𝒅", "_9755");
		}

		if (this._5840(_3786))
			return _5867('g', "𝑔", "爆破清音");
		if (this._5843(_3786))
		{
			let _3642;
			_3642 = this._5842(_3786);
			return _5867(_3642, "𝖌", "爆破声带音");
		}
		if (this._3623(_3786))
		{
			let _3642;
			_3642 = this._5845(_3786);
			return _5867(_3642, "ǥ", "爆破声带音");
		}
		if (this._5848(_3786))
		{
			let _3642;
			_3642 = this._5847(_3786);
			return _5867(_3642, "𝕘", "_9755");
		}
		if (this._5851(_3786))
		{
			let _3642;
			_3642 = this._5850(_3786);
			return _5867(_3642, "𝒈", "_9755");
		}
		if (_3786 == this._2171)
			return _5867('o', "𓍱");
		if (_3786 == 'ʋ')
			return _5867('v', "ʋ");
		if (_3786 == this._3870)
			return _5867('f', "ʋ̥");

		if (_3786 == this._3862)
			return _5867('b', "ѣ","浊辅音前声带音");
		if (_3786 == this._3863)
			return _5867('d', "𝓭", "浊辅音前声带音");
		if (_3786 == this._3864)
			return _5867('g', "𝓰", "浊辅音前声带音");

		return _2167._5865.get(_3786);
	}
	static _5852(_3786)
	{
		let _1476;
		_1476 = this._5866(_3786);
		if (_1476 == null)
			console.assert(0);
		let _857;
		_857 = new _2167();
		_857._1665 = _1476._1665;
		_857._2413 = _1476._2413;
		_857._3859 = _1476._3859;
		return _857;
	}
	static _5869(_3786)
	{
		let _1476;
		_1476 = this._5866(_3786);
		if (_1476 == null)
			console.assert(0);
		return [_1476._1809, _1476._1810, _1476._1811];
	}
	static _3616(_3859)
	{
		if (_3859 == "普通声带音" || _3859 == "_9755" || _3859 == "浊辅音过度到元音" || _3859 == "_6374" || _3859 == "英语bglr过度音" || _3859 == "浊辅音" || _3859 == "清辅音后的浊辅音" || _3859 == "爆破声带音" || _3859 == "英语bglr爆破音" || _3859 == "过度声带音" || _3859 == "过度到浊辅音前声带音" || _3859 == "浊辅音前声带音" || _3859 == "不送气破擦音后部")
			return true;
		return false;
	}
	static _5870(_3786)
	{
		if (this._5486(_3786))
			return false;
		if (this._5516(_3786))
			return false;
		if (this._5521(_3786))
			return false;
		if (this._5552(_3786))
			return true;
		if (_3786 == 'ɾ' || _3786 == 'ɺ')
			return true;
		if (this._5434(_3786))
			return true;

		let _5871;
		_5871 = _2167._5852(_3786);
		let _3859;
		_3859 = _5871._3859;
		if (_2167._3616(_3859))
			return true;
		return false;
    }
	static _5872(_3786)
	{
		if (this._5486(_3786))
			return false;
		if (this._5516(_3786))
			return false;
		if (this._5521(_3786))
			return false;
		if (this._5552(_3786))
			return false;
		if (_3786 == 'ɺ' || _3786 == 'ɾ')
			return false;

		if (!_2167._5870(_3786))
			return false
		if (_2167._3620(_3786))
			return true;
		if (_2167._5431(_3786))
			return true;
		if (_2167._5432(_3786))
			return true;
		return false;
    }
	static _5873(_3786)
	{
		return 0.3;
	}
	static _5874(_5875,_5569)
	{
		let _1650;
		if (_5875 == 'ɕ')
		{
			_1650 = 'ɕ';
		}
		else if (_5875 == this._3706)
		{
			_1650 = _2167._3706;
		}
		else if (_5875 == 'ʑ')
		{
			_1650 = 'ʑ';
		}
		else if (_5875 == this._3707)
		{
			_1650 = _2167._3707;
		}
		else if (_5875 == 'l')
		{
			_1650 = _2167._5556(_5569);
		}
		else if (_5875 == 'ɺ')
		{
			_1650 = _2167._5558(_5569);
		}
		else if (_5875 == 'n')
		{
			_1650 = _2167._5559(_5569);
		}
		else if (_5875 == 'θ')
		{
			if (_2167._5450(_5569))
				_1650 = _2167._3878;
		}
		else if (_5875 == 'ð')
		{
			if (_2167._5450(_5569))
				_1650 = _2167._3879;
		}
		else if (_5875 == 's')
		{
			if (_2167._5450(_5569))
				_1650 = _2167._3876;
		}
		else if (_5875 == 'z')
		{
			if (_2167._5450(_5569))
				_1650 = _2167._3872;
		}
		else if (_5875 == 'ʃ')
		{
			if (_2167._5450(_5569))
				_1650 = _2167._3880;
		}
		else if (_5875 == 'ʒ')
		{
			if (_2167._5450(_5569))
				_1650 = _2167._3881;
		}
		else if (_5875 == 'ʐ')
		{
			if (_2167._5450(_5569))
				_1650 = _2167._3874;
		}
		else if (_5875 == 'ʂ')
		{
			if (_2167._5450(_5569))
				_1650 = _2167._3877;
		}
		else if (_5875 == this._3820)
		{
			_1650 = _2167._5617(_5569);
		}
		else if (_5875 == this._3821)
		{
			_1650 = _2167._5576(_5569);
		}
		else if (_5875 == this._3822)
		{
			_1650 = _2167._5584(_5569);
		}
		else if (_5875 == this._3823)
		{
			_1650 = _2167._5591(_5569);
		}
		else if (_5875 == 'h')
		{
			_1650 = _2167._5598(_5569);
		}
		else if (_5875 == 'x')
		{
			_1650 = _2167._5605(_5569);
		}
		else if (_5875 == 'p')
		{
			_1650 = _2167._5801(_5569);
		}
		else if (_5875 == 't')
		{
			_1650 = _2167._5826(_5569);
		}
		else if (_5875 == 'k')
		{
			_1650 = _2167._5839(_5569);
		}
		else if (_5875 == 'b')
		{
			_1650 = _2167._5807(_5569);
		}
		else if (_5875 == 'f')
		{
			_1650 = _2167._5815(_5569);
		}
		else if (_5875 == 'd')
		{
			_1650 = _2167._5831(_5569);
		}
		else if (_5875 == 'g')
		{
			_1650 = _2167._5844(_5569);
		}
		else if (_5875 == 'v')
		{
			_1650 = _2167._5612(_5569);
		}
		else if (_5875 == this._3824)
		{
			_1650 = _2167._5624(_5569);
		}
		else if (_5875 == this._3825)
		{
			
			_1650 = _2167._5411;
		}
		else if (_5875 == this._3885)
		{
			_1650 = _2167._5723(_5569);
		}
		else if (_5875 == this._3818)
		{
			_1650 = _2167._5399;
		}
		else if (_5875 == this._3702)
		{
			_1650 = this._5404;
		}
		else if (_5875 == this._3703)
		{
			_1650 = this._5405;
		}
		else if (_5875 == this._3819 || _5875 == this._3865)
		{
			_1650 = _2167._5402;
		}
		else if (_5875 == 'ʦ' || _5875 == 'ʣ')
		{
			_1650 = _2167._5729(_5569);
		}
		else if (_5875 == 'ʧ' || _5875 == 'ʤ')
		{
			
			_1650 = _2167._5413;
		}
		else if (_5875 == this._3866 || _5875 == this._5876)
		{
			_1650 = _2167._5735(_5569);
		}
		else if (_5875 == 'ʨ' || _5875 == 'ʥ')
		{
			_1650 = this._5395;
		}
		else if (_5875 == this._3704 || _5875 == this._3705)
		{
			_1650 = this._5396;
		}
		else if (_5875 == 'n')
		{
			_1650 = this._5559(_5569);
		}
		else if (_5875 == 'm')
		{
			_1650 = this._5564(_5569);
		}
		
		return _1650;
	}
	static _5877(_5875, _5569)
	{
		if (_2167._5874(_5875, _5569))
			return true;
		return false;
    }
	static _5878(_5875, _5569)
	{
		let _1650;
		_1650 = _2167._5874(_5875, _5569);
		if (_1650)
			return _1650;
		return _5875;
	}
	static _5879(_5875, _5569)
	{
		let _5880;
		_5880 = 0;
		if (_5875 == _2167._3821 || _5875 == _2167._3822 || _5875 == _2167._3823 || _5875 == 'h' || _5875 == 'x')
		{
			_5880 = 1;
			if (_5875 == _2167._3821)
			{
				if (_2167._5454(_5569))
					_5880 = 1;
				else if (_5569 == 'ɑ' || _5569 == 'o' || _5569 == 'ɔ' || _5569 == 'ʌ' || _5569 == 'ɛ' || _5569 == 'æ')
					_5880 = 1;
			}
		}
		else
		{
			_5880 = 1;
			if (_5875 == 'p' || _5875 == 'b' || _5875 == 'f')
			{
				if (_5875 == 'f' && (_5569 == 'u' || _5569 == 'ʋ' || _5569 == 'v'))
					_5880 = 0;
				if (_5875 == 'f' && _5569 == 'i')
					_5880 = 0;
				else if (_5569 == 'a' || _5569 == 'ä' || _5569 == 'ɑ' || _5569 == 'ʌ' || _5569 == 'ɤ' || _5569 == 'ə' || _5569 == 'ɜ' || _5569 == 'ɐ' || _5569 == 'ɯ')
					_5880 = 2;
				else if (_5569 == 'u' )
					_5880 = 2;
				else if (_5569 == 'ʊ' || _5569 == 'o' || _5569 == 'ɵ' || _5569 == this._3649 || _5569 == 'ɔ' )
					_5880 = 1;
				else if ( _5569 == 'ɒ')
					_5880 = 2;
				else if (_5569 == 'e' || _5569 == this._3861 || _5569 == 'ɛ' || _5569 == 'æ')
					_5880 = 2;
			}
			else if (_5875 == 't' || _5875 == 'd')
			{
				
				
				
				if (_5569 == 'æ')
					_5880 = 2;
			}
		}

		let _5881, _5882, _5883;
		_5881 = _5882 = _5883 = null;
		if (_5880 >= 1)
		{
			switch (_5875)
			{
				case _2167._3821: _5881 = _2167._5579(_5569); break;
				case _2167._3822: _5881 = _2167._5586(_5569); break;
				case _2167._3823: _5881 = _2167._5593(_5569); break;
				case 'h': _5881 = _2167._5600(_5569); break;
				case 'x': _5881 = _2167._5607(_5569); break;
				case 'p': _5881 = _2167._5804(_5569); break;
				case 't': _5881 = _2167._5828(_5569); break;
				case 'k': _5881 = _2167._5841(_5569); break;
				case 'b': _5881 = _2167._5807(_5569); break;
				case 'f': _5881 = _2167._5817(_5569); break;
				case 'd': _5881 = _2167._5831(_5569); break;
				case 'g': _5881 = _2167._5844(_5569); break;
				default: console.assert(0); break;
			}
		}
		if (_5880 >= 2)
		{
			switch (_5875)
			{
				case 'p': case 'b': _5882 = _2167._5809(_5569); break;
				case 'f': _5882 = _2167._5820(_5569); break;
				case 't':case 'd':_5882 = _2167._5833(_5569);break;
				case 'k':case 'g':_5882 = _2167._5846(_5569);break;
				default: console.assert(0); break;
			}
		}
		if (_5880 >= 3)
		{
			switch (_5875)
			{
				case 'p': case 'b': _5883 = _2167._5812(_5569); break;
				case 'f': _5883 = _2167._5823(_5569); break;
				case 't':case 'd':_5883 = _2167._5836(_5569);break;
				case 'k':case 'g':_5883 = _2167._5849(_5569);break;
				default: console.assert(0); break;
			}
		}			
		return [_5881, _5882, _5883];
	}
}



var _5884 =
	[
		["m",      { _1665: "m", _3859: "浊辅音",       _1809:192, _1810: 128*0/6, _1811: 128*0/4}],
		["ɱ",      { _1665: "ɱ", _3859: "浊辅音",       _1809:192, _1810: 128*1/6, _1811: 128*0/4}],
		["n",      { _1665: "n", _3859: "浊辅音",       _1809:192, _1810: 128*2/6, _1811: 128*0/4}],
		["ɳ",      { _1665: "ɳ", _3859: "浊辅音",       _1809:192, _1810: 128*3/6, _1811: 128*0/4}],
		["ɲ",      { _1665: "ɲ", _3859: "浊辅音",       _1809:192, _1810: 128*4/6, _1811: 128*0/4}],
		["ŋ",      { _1665: "ŋ", _3859: "浊辅音",       _1809:192, _1810: 128*5/6, _1811: 128*0/4}],
		["ɴ",      { _1665: "ɴ", _3859: "浊辅音",       _1809:192, _1810: 128*6/6, _1811: 128*0/4}],
			       
		[_2167._3821,{ _1665: "pʰ", _3859: "爆破清音",        _1809:  0, _1810: 128*0/2, _1811: 128*1/4}],
		["p",      { _1665: "p", _3859: "爆破清音",       _1809:  0, _1810: 128*0/2, _1811: 128*1/4}],
		["b",      { _1665: "b", _3859: "爆破声带音",      _1809: 32, _1810: 128*0/2, _1811: 128*1/4}],
		[_2167._3862,  { _1665: "ѣ", _3859: "浊辅音前声带音",   _1809: 32, _1810: 128*0/2, _1811: 128*1/4}],
		[_2167._3822, { _1665: "tʰ", _3859: "爆破清音",       _1809:  0, _1810: 128*1/2, _1811: 128*1/4}],
		["t",      { _1665: "t", _3859: "爆破清音",        _1809:  0, _1810: 128*1/2, _1811: 128*1/4}],
		["d",      { _1665: "d", _3859: "爆破声带音",      _1809: 32, _1810: 128*1/2, _1811: 128*1/4}],
		[_2167._3863,  { _1665: "𝓭", _3859: "浊辅音前声带音",   _1809: 32, _1810: 128*1/2, _1811: 128*1/4}],
		[_2167._3823, { _1665: "kʰ", _3859: "爆破清音",        _1809:  0, _1810: 128*2/2, _1811: 128*1/4}],
		["k",      { _1665: "k", _3859: "爆破清音",        _1809:  0, _1810: 128*2/2, _1811: 128*1/4}],
		["g",      { _1665: "g", _3859: "爆破声带音",      _1809: 32, _1810: 128*2/2, _1811: 128*1/4}],
		[_2167._3864,   { _1665: "𝓰", _3859:"浊辅音前声带音",   _1809: 32, _1810: 128*2/2, _1811: 128*1/4}],
		["ɢ",      { _1665: "ɢ", _3859: "爆破声带音",      _1809: 32, _1810: 128*2.5/2, _1811: 128*1/4}],
			       
		["s",      { _1665: "s", _3859: "清摩擦音",        _1809:  0, _1810: 128*0/3, _1811: 128*2/4}],
		["z",      { _1665: "z", _3859: "浊辅音",          _1809: 32, _1810: 128*0/3, _1811: 128*2/4}],
		["ʃ",      { _1665: "ʃ", _3859: "清摩擦音",        _1809:  0, _1810: 128*1/3, _1811: 128*2/4}],
		["ʒ",      { _1665: "ʒ", _3859: "浊辅音",          _1809: 32, _1810: 128*1/3, _1811: 128*2/4}],
		["ʂ",      { _1665: "ʂ", _3859: "清摩擦音",        _1809:  0, _1810: 128*2/3, _1811: 128*2/4}],
		["ʐ",      { _1665: "ʐ", _3859: "浊辅音",          _1809: 32, _1810: 128*2/3, _1811: 128*2/4}],
		["ɕ",      { _1665: "ɕ", _3859: "清摩擦音",        _1809:  0, _1810: 128*3/3, _1811: 128*2/4}],
		["ʑ",      { _1665: "ʑ", _3859: "浊辅音",         _1809: 32, _1810: 128*3/3, _1811: 128*2/4}],
			       
		["ɸ",      { _1665: "ɸ", _3859: "清摩擦音",     _1809:  0, _1810: 128*0/5, _1811: 128*3/4}],
		["β",      { _1665: "β", _3859: "浊辅音",       _1809: 32, _1810: 128*0/5, _1811: 128*3/4}],
		["f",      { _1665: "f", _3859: "清摩擦音",     _1809:  0, _1810: 128*1/5, _1811: 128*3/4}],
		["v",      { _1665: "v", _3859: "浊辅音",       _1809: 32, _1810: 128*1/5, _1811: 128*3/4}],
		["θ",      { _1665: "θ", _3859: "清摩擦音",     _1809:  0, _1810: 128*2/5, _1811: 128*3/4}],
		["ð",      { _1665: "ð", _3859: "浊辅音",       _1809: 32, _1810: 128*2/5, _1811: 128*3/4}],
		["ç",      { _1665: "ç", _3859: "清摩擦音",     _1809:  0, _1810: 128*3/5, _1811: 128*3/4}],
		["ʝ",      { _1665: "ʝ", _3859: "浊辅音",       _1809:  0, _1810: 128*3/5, _1811: 128*3/4}],
		["x",      { _1665: "x", _3859: "清摩擦音",      _1809:  0, _1810: 128*4/5, _1811: 128*3/4}],
		["h",      { _1665: "h", _3859: "清摩擦音",     _1809:  0, _1810: 128*5/5, _1811: 128*3/4}],

		[_2167._3868 , { _1665: "ɹ̥ ", _3859: "清摩擦音",      _1809:  0,  _1810: 128*0/4, _1811: 128*4/4}],
		["ɹ",      { _1665: "ɹ", _3859: "浊辅音",        _1809: 192, _1810: 128*0/4, _1811: 128*4/4}],
		[_2167._3871,  { _1665: "ɹ̥ʷ",_3859: "清摩擦音",       _1809: 0,   _1810: 128*0/4, _1811: 128*4/4}],
		[_2167._3820,  { _1665: "ɹʷ",_3859: "浊辅音",       _1809: 192, _1810: 128*0/4, _1811: 128*4/4}],
		["ɾ",      { _1665: "ɾ", _3859: "浊辅音",       _1809: 192, _1810: 128*1/4, _1811: 128*4/4}],
		[_2167._3869 ,  { _1665: "ɾ̥ ",_3859: "浊辅音",       _1809: 0,   _1810: 128*1/4, _1811: 128*4/4}],
		["j",      { _1665: "j", _3859: "浊辅音",       _1809: 192, _1810: 128*2/4, _1811: 128*4/4}],
		["w",      { _1665: "w", _3859: "浊辅音",       _1809: 192, _1810: 128*3/4, _1811: 128*4/4}],
		["l",      { _1665: "l", _3859: "浊辅音",       _1809: 192, _1810: 128*4/4, _1811: 128*4/4}],
		["ɫ",      { _1665: "ɫ", _3859: "浊辅音",       _1809: 192, _1810: 128*4/4, _1811: 128*4/4}],


		["i",      { _1665: "i", _3859: "普通声带音",   _1809: 192, _1810: 128*0/2, _1811: 128*0/6}],
		["y",      { _1665: "y", _3859: "普通声带音",   _1809: 255, _1810: 128*0/2, _1811: 128*0/6}],
		["ɨ",      { _1665: "ɨ", _3859: "普通声带音",   _1809: 192, _1810: 128*1/2, _1811: 128*0/6}],
		["ʉ",      { _1665: "ʉ", _3859: "普通声带音",   _1809: 255, _1810: 128*1/2, _1811: 128*0/6}],
		["ɯ",      { _1665: "ɯ", _3859: "普通声带音",   _1809: 192, _1810: 128*2/2, _1811: 128*0/6}],
		["ɰ",      { _1665: "ɰ", _3859: "普通声带音",   _1809: 192, _1810: 128*2/2, _1811: 128*0.5/6}],
		
		["u",      { _1665: "u", _3859: "普通声带音",    _1809: 255, _1810: 128*2/2, _1811: 128*0/6}],
												  
		["ɪ",      { _1665: "ɪ", _3859: "普通声带音",    _1809: 192, _1810: 128*0/2, _1811: 128*1/6}],
		["ʊ",      { _1665: "ʊ", _3859: "普通声带音",    _1809: 255, _1810: 128*2/2, _1811: 128*1/6}],


		["e",      { _1665: "e", _3859: "普通声带音",    _1809: 192, _1810: 128*0/2, _1811: 128*2/6}],
		[_2167._3861,  { _1665: "e̞",_3859: "普通声带音",    _1809: 192, _1810: 128*0/2, _1811: 128*2/6}],
		["ø",      { _1665: "ø", _3859: "普通声带音",    _1809: 255, _1810: 128*0/2, _1811: 128*2/6}],
		["ɘ",      { _1665: "ɘ", _3859: "普通声带音",    _1809: 192, _1810: 128*1/2, _1811: 128*2/6}],
		["ɵ",      { _1665: "ɵ", _3859: "普通声带音",    _1809: 255, _1810: 128*1/2, _1811: 128*2/6}],
		["ɤ",      { _1665: "ɤ", _3859: "普通声带音",    _1809: 192, _1810: 128*2/2, _1811: 128*2/6}],
		["o",      { _1665: "o", _3859: "普通声带音",    _1809: 255, _1810: 128*2/2, _1811: 128*2/6}],
		[_2167._3649, { _1665: "o̞",_3859: "普通声带音",     _1809: 255, _1810: 128*2/2, _1811: 128*2/6}],

		["ə",      { _1665: "ə", _3859: "普通声带音",    _1809:  96, _1810:      64, _1811: 128*3/6}],

		["ɛ",      { _1665: "ɛ", _3859: "普通声带音",    _1809: 192, _1810: 128*0/2, _1811: 128*4/6}],
		["œ",      { _1665: "œ", _3859: "普通声带音",    _1809: 255, _1810: 128*0/2, _1811: 128*4/6}],
		["ɜ",      { _1665: "ɜ", _3859: "普通声带音",    _1809: 192, _1810: 128*1/2, _1811: 128*4/6}],
		["ɞ",      { _1665: "ɞ", _3859: "普通声带音",    _1809: 255, _1810: 128*1/2, _1811: 128*4/6}],
		["ʌ",      { _1665: "ʌ", _3859: "普通声带音",    _1809: 192, _1810: 128*2/2, _1811: 128*4/6}],
		["ɔ",      { _1665: "ɔ", _3859: "普通声带音",    _1809: 255, _1810: 128*2/2, _1811: 128*4/6}],
												  
		["æ",      { _1665: "æ", _3859: "普通声带音",    _1809: 192, _1810: 128*0/2, _1811: 128*5/6}],
		["ɐ",      { _1665: "ɐ", _3859: "普通声带音",    _1809: 192, _1810: 128*1/2, _1811: 128*5/6}],
												  
		["a",      { _1665: "a", _3859: "普通声带音",    _1809: 192, _1810: 128*0/1, _1811: 128*6/6}],
		["ä",      { _1665: "ä", _3859: "普通声带音",    _1809: 192, _1810: 128*0/1, _1811: 128*6/6}],
		["ɶ",      { _1665: "ɶ", _3859: "普通声带音",    _1809: 255, _1810: 128*0/1, _1811: 128*6/6}],
		["ɑ",      { _1665: "ɑ", _3859: "普通声带音",    _1809: 192, _1810: 128*1/1, _1811: 128*6/6}],
		["ɒ",      { _1665: "ɒ", _3859: "普通声带音",    _1809: 255, _1810: 128*1/1, _1811: 128*6/6}],
												  
		["ʅ",      { _1665: "ʅ", _3859: "普通声带音",    _1809: 192, _1810: 128*0/2, _1811: 128*0/6}],
		["ɿ",      { _1665: "ɿ", _3859: "普通声带音",    _1809: 192, _1810: 128*0/2, _1811: 128*0/6}],

		[_2167._3824,  { _1665: "ʦʰ", _3859: "清摩擦音",   _1809: 192, _1810: 128*0/5, _1811: 192}],
		["ʦ",      { _1665: "ʦ",  _3859: "清摩擦音",    _1809: 192, _1810: 128*0/5, _1811: 192}],
		["ʣ",      { _1665: "ʣ",  _3859: "浊辅音",     _1809: 255, _1810: 128*0/5, _1811: 192}],
		[_2167._3825,  { _1665: "ʧʰ", _3859: "清摩擦音",    _1809: 192, _1810: 128*1/5, _1811: 192}],
		["ʧ",      { _1665: "ʧ",  _3859: "清摩擦音",     _1809: 192,  _1810: 128*1/5,_1811: 192}],
		["ʤ",      { _1665: "ʤ",  _3859: "浊辅音",     _1809: 255, _1810: 128*1/5, _1811: 192 }],
		[_2167._3818,{ _1665:"tɹ̥ʷʰ",_3859: "破擦音",     _1809: 192, _1810: 128*2/5, _1811: 192}],
		[_2167._3819, { _1665:"tɹ̥ʷ", _3859: "破擦音",     _1809: 192, _1810: 128*2/5, _1811: 192}],
		[_2167._3865, { _1665: "dɹʷ",_3859: "浊辅音",     _1809: 255, _1810: 128*2/5, _1811: 192 }],
		[_2167._3885, { _1665: "tʂʰ",_3859: "清摩擦音",   _1809: 192,  _1810: 128*3/5,_1811: 192}],
		[_2167._3866,  { _1665: "tʂ", _3859: "清摩擦音",   _1809: 192,  _1810: 128*3/5,_1811: 192}],
		[_2167._3867,  { _1665: "dʐ", _3859: "浊辅音",     _1809: 255, _1810: 128*3/5, _1811: 192}],
		[_2167._3702,  { _1665: "ʨʰ", _3859: "清摩擦音",   _1809: 192,  _1810: 128*5/5, _1811: 192}],
		["ʨ",      { _1665: "ʨ",  _3859: "清摩擦音",    _1809: 192,  _1810: 128*5/5, _1811: 192}],
		["ʥ",      { _1665: "ʥ",  _3859: "浊辅音",     _1809: 255,  _1810: 128*5/5, _1811: 192}],
	];
_2167._5865 = new Map(_5884);
_2167._1385();
	


// ---- _360/_389.js ----
﻿class _5885
{
	static _5886(_3779, _3780)
	{
		while (true)
		{
			if (!_3779)
				break;
			let _5875;
			_5875 = _3779[_3779.length - 1];
			if (_5875 == 'w')
			{
				_3780 = 'u' + _3780;
				_3779 = _870._1654(_3779, _3779.length - 1);
			}
			else if (_5875 == 'j')
			{
				_3780 = 'i' + _3780;
				_3779 = _870._1654(_3779, _3779.length - 1);
			}
			else
				break;
		}
		
		_3780 = _3780.replaceAll("j", "i");
		_3780 = _3780.replaceAll("w", "u");
		
		return [_3779, _3780];
	}
}



// ---- _360/_368/_369.js ----
﻿


class _2060
{
    static _2061;
    static _1385()
    {
		let _1670 =
			[
				["ê", ["", "ɛ", ""]],

				["a", ["", "ä", ""]],
				["ai", ["", "ai", ""]],
				["an", ["", "a", "n"]],
				["ang", ["", "ɑ", "ŋ"]],
				["ao", ["", "ɑu", ""]],

				["bai", ["p", "ai", ""]],
				["bang", ["p", "ɑ", "ŋ"]],
				["ban", ["p", "a", "n"]],
				["bao", ["p", "ɑu", ""]],
				["ba", ["p", "ä", ""]],
				["bei", ["p", "ei", ""]],
				["beng", ["p", "ɤ", "ŋ"]],
				["ben", ["p", "ɤ", "n"]],
				["bian", ["p", "iɛ", "n"]],
				["biao", ["p", "iau", ""]],
				["bie", ["p", "iɛ", ""]],
				["bing", ["p", "i", "ŋ"]],
				["bin", ["p", "i", "n"]],
				["bi", ["p", "i", ""]],
				["bo", ["p", "o𓍱", ""]],
				["bu", ["p", "u", ""]],
				["cai", ["tsʰ", "ai", ""]],
				["cang", ["tsʰ", "ɑ", "ŋ"]],
				["can", ["tsʰ", "a", "n"]],
				["cao", ["tsʰ", "ɑu", ""]],
				["ca", ["tsʰ", "ä", ""]],
				["cei", ["tsʰ", "ei", ""]],
				["ceng", ["tsʰ", "ɤ", "ŋ"]],
				["cen", ["tsʰ", "ɤ", "n"]],
				["ce5", ["tsʰ", "ə", ""]],
				["ce", ["tsʰ", "ɤ", ""]],
				["chai", ["tʂʰ", "ai", ""]],
				["chang", ["tʂʰ", "ɑ", "ŋ"]],
				["chan", ["tʂʰ", "a", "n"]],
				["chao", ["tʂʰ", "ɑu", ""]],
				["cha", ["tʂʰ", "ä", ""]],
				["cheng", ["tʂʰ", "ɤ", "ŋ"]],
				["chen", ["tʂʰ", "ɤ", "n"]],
				["che5", ["tʂʰ", "ə5", ""]],
				["che", ["tʂʰ", "ɤ", ""]],
				["chi", ["tʂʰ", "ʅ", ""]],
				["chong", ["tʂʰ", "u", "ŋ"]],
				["chou", ["tʂʰ", "ou", ""]],
				["chuai", ["tʂʰ", "uai", ""]],
				["chuang", ["tʂʰ", "ua", "ŋ"]],
				["chuan", ["tʂʰ", "ua", "n"]],
				["chua", ["tʂʰ", "ua", ""]],
				["chui", ["tʂʰ", "uei", ""]],
				["chun", ["tʂʰ", "uə", "n"]],
				["chuo", ["tʂʰ", "uo𓍱", ""]],
				["chu", ["tʂʰ", "u", ""]],
				["ci", ["tsʰ", "ɿ", ""]],
				["cong", ["tsʰ", "u", "ŋ"]],
				["cou", ["tsʰ", "ou", ""]],
				["cuan", ["tsʰ", "ua", "n"]],
				["cui", ["tsʰ", "uei", ""]],
				["cun", ["tsʰ", "uə", "n"]],
				["cuo", ["tsʰ", "uo𓍱", ""]],
				["cu", ["tsʰ", "u", ""]],
				["dai", ["t", "ai", ""]],
				["dang", ["t", "ɑ", "ŋ"]],
				["dan", ["t", "a", "n"]],
				["dao", ["t", "ɑu", ""]],
				["da", ["t", "ä", ""]],
				["dei", ["t", "ei", ""]],
				["deng", ["t", "ɤ", "ŋ"]],
				["den", ["t", "ɤ", "n"]],
				["de5", ["t", "ə", ""]],
				["de", ["t", "ɤ", ""]],
				["dian", ["t", "iɛ", "n"]],
				["diao", ["t", "iau", ""]],
				["dia", ["t", "ia", ""]],
				["die", ["t", "iɛ", ""]],
				["ding", ["t", "i", "ŋ"]],
				["di", ["t", "i", ""]],
				["diu", ["t", "iɤu", ""]],
				["dong", ["t", "u", "ŋ"]],
				["dou", ["t", "ou", ""]],
				["duan", ["t", "ua", "n"]],
				["dui", ["t", "uei", ""]],
				["dun", ["t", "uə", "n"]],
				["duo", ["t", "uo𓍱", ""]],
				["du", ["t", "u", ""]],
				["e5", ["", "ə", ""]],
				["e", ["", "ɤ", ""]],
				["ei", ["", "ei", ""]],
				["en", ["", "ɤ", "n"]],
				["eng", ["", "ɤ", "ŋ"]],
				["er", ["", "ərr", ""]],
				["fa", ["f", "ä", ""]],
				["fan", ["f", "a", "n"]],
				["fang", ["f", "ɑ", "ŋ"]],
				["fe5", ["f", "ə", ""]],
				["fe", ["f", "ɤ", ""]],
				["fei", ["f", "ei", ""]],
				["fen", ["f", "ɤ", "n"]],
				["feng", ["f", "ɤ", "ŋ"]],
				["fo", ["f", "o𓍱", ""]],
				["fou", ["f", "ou", ""]],
				["fu", ["f", "ʋ", ""]],
				["gai", ["k", "ai", ""]],
				["ga", ["k", "ä", ""]],
				["gang", ["k", "ɑ", "ŋ"]],
				["gan", ["k", "a", "n"]],
				["gao", ["k", "ɑu", ""]],
				["gei", ["k", "ei", ""]],
				["ge5", ["k", "ə", ""]],
				["ge", ["k", "ɤ", ""]],
				["geng", ["k", "ɤ", "ŋ"]],
				["gen", ["k", "ɤ", "n"]],
				["gong", ["k", "u", "ŋ"]],
				["gou", ["k", "ou", ""]],
				["guai", ["k", "uai", ""]],
				["gua", ["k", "ua", ""]],
				["guang", ["k", "ua", "ŋ"]],
				["guan", ["k", "ua", "n"]],
				["gui", ["k", "uei", ""]],
				["gu", ["k", "u", ""]],
				["gun", ["k", "uə", "n"]],
				["guo", ["k", "uo𓍱", ""]],
				["hai", ["x", "ai", ""]],
				["hang", ["x", "ɑ", "ŋ"]],
				["han", ["x", "a", "n"]],
				["hao", ["x", "ɑu", ""]],
				["ha", ["x", "ä", ""]],
				["hei", ["x", "ei", ""]],
				["heng", ["x", "ɤ", "ŋ"]],
				["hen", ["x", "ɤ", "n"]],
				["he5", ["x", "ə", ""]],
				["he", ["x", "ɤ", ""]],
				["hong", ["x", "u", "ŋ"]],
				["hou", ["x", "ou", ""]],
				["huai", ["x", "uai", ""]],
				["huang", ["x", "ua", "ŋ"]],
				["huan", ["x", "ua", "n"]],
				["hua", ["x", "ua", ""]],
				["hui", ["x", "uei", ""]],
				["hun", ["x", "uə", "n"]],
				["huo", ["x", "uo𓍱", ""]],
				["hu", ["x", "u", ""]],
				["jiang", ["tɕ", "iɑ", "ŋ"]],
				["jian", ["tɕ", "iɛ", "n"]],
				["jiao", ["tɕ", "iau", ""]],
				["jia", ["tɕ", "ia", ""]],
				["jie", ["tɕ", "iɛ", ""]],
				["jing", ["tɕ", "i", "ŋ"]],
				["jin", ["tɕ", "i", "n"]],
				["jiong", ["tɕ", "iu", "ŋ"]],
				["ji", ["tɕ", "i", ""]],
				["jiu", ["tɕ", "iɤu", ""]],
				["juan", ["tɕ", "ya", "n"]],
				["jue", ["tɕ", "yɤ", ""]],
				["jun", ["tɕ", "y", "n"]],
				["ju", ["tɕ", "y", ""]],
				["kai", ["kʰ", "ai", ""]],
				["ka", ["kʰ", "ä", ""]],
				["kang", ["kʰ", "ɑ", "ŋ"]],
				["kan", ["kʰ", "a", "n"]],
				["kao", ["kʰ", "ɑu", ""]],
				["kei", ["kʰ", "ei", ""]],
				["ke5", ["kʰ", "ə", ""]],
				["ke", ["kʰ", "ɤ", ""]],
				["keng", ["kʰ", "ɤ", "ŋ"]],
				["ken", ["kʰ", "ɤ", "n"]],
				["kong", ["kʰ", "u", "ŋ"]],
				["kou", ["kʰ", "ou", ""]],
				["kuai", ["kʰ", "uai", ""]],
				["kua", ["kʰ", "ua", ""]],
				["kuang", ["kʰ", "ua", "ŋ"]],
				["kuan", ["kʰ", "ua", "n"]],
				["kui", ["kʰ", "uei", ""]],
				["ku", ["kʰ", "u", ""]],
				["kun", ["kʰ", "uə", "n"]],
				["kuo", ["kʰ", "uo𓍱", ""]],
				["lai", ["l", "ai", ""]],
				["la", ["l", "ä", ""]],
				["lang", ["l", "ɑ", "ŋ"]],
				["lan", ["l", "a", "n"]],
				["lüe", ["l", "yɛ", ""]],
				["lü", ["l", "y", ""]],
				["lao", ["l", "ɑu", ""]],
				["lei", ["l", "ei", ""]],
				["le5", ["l", "ə", ""]],
				["le", ["l", "ɤ", ""]],
				["leng", ["l", "ɤ", "ŋ"]],
				["lia", ["l", "ia", ""]],
				["liang", ["l", "iɑ", "ŋ"]],
				["lian", ["l", "iɛ", "n"]],
				["liao", ["l", "iau", ""]],
				["lie", ["l", "iɛ", ""]],
				["li", ["l", "i", ""]],
				["ling", ["l", "i", "ŋ"]],
				["lin", ["l", "i", "n"]],
				["liu", ["l", "iɤu", ""]],
				["lo", ["l", "o𓍱", ""]],
				["long", ["l", "u", "ŋ"]],
				["lou", ["l", "ou", ""]],
				["luan", ["l", "ua", "n"]],
				["lu", ["l", "u", ""]],
				["lun", ["l", "uə", "n"]],
				["luo", ["l", "uo𓍱", ""]],
				["mai", ["m", "ai", ""]],
				["ma", ["m", "ä", ""]],
				["mang", ["m", "ɑ", "ŋ"]],
				["man", ["m", "a", "n"]],
				["mao", ["m", "ɑu", ""]],
				["mei", ["m", "ei", ""]],
				["me5", ["m", "ə", ""]],
				["me", ["m", "ɤ", ""]],
				["meng", ["m", "ɤ", "ŋ"]],
				["men", ["m", "ɤ", "n"]],
				["mian", ["m", "iɛ", "n"]],
				["miao", ["m", "iau", ""]],
				["mie", ["m", "iɛ", ""]],
				["mi", ["m", "i", ""]],
				["ming", ["m", "i", "ŋ"]],
				["min", ["m", "i", "n"]],
				["miu", ["m", "iɤu", ""]],
				["mo", ["m", "o𓍱", ""]],
				["mou", ["m", "ou", ""]],
				["mu", ["m", "u", ""]],
				["nai", ["n", "ai", ""]],
				["na", ["n", "ä", ""]],
				["nang", ["n", "ɑ", "ŋ"]],
				["nan", ["n", "a", "n"]],
				["nüe", ["n", "yɛ", ""]],
				["nü", ["n", "y", ""]],
				["nao", ["n", "ɑu", ""]],
				["nei", ["n", "ei", ""]],
				["ne5", ["n", "ə", ""]],
				["ne", ["n", "ɤ", ""]],
				["neng", ["n", "ɤ", "ŋ"]],
				["nen", ["n", "ɤ", "n"]],
				["niang", ["n", "iɑ", "ŋ"]],
				["nian", ["n", "iɛ", "n"]],
				["niao", ["n", "iau", ""]],
				["nie", ["n", "iɛ", ""]],
				["ning", ["n", "i", "ŋ"]],
				["ni", ["n", "i", ""]],
				["nin", ["n", "i", "n"]],
				["niu", ["n", "iɤu", ""]],
				["nong", ["n", "u", "ŋ"]],
				["nou", ["n", "ou", ""]],
				["nuan", ["n", "ua", "n"]],
				["nun", ["n", "uə", "n"]],
				["nu", ["n", "u", ""]],
				["nuo", ["n", "uo𓍱", ""]],
				["o", ["", "o𓍱", ""]],
				["ou", ["", "ou", ""]],
				["pai", ["pʰ", "ai", ""]],
				["pang", ["pʰ", "ɑ", "ŋ"]],
				["pan", ["pʰ", "a", "n"]],
				["pao", ["pʰ", "ɑu", ""]],
				["pa", ["pʰ", "ä", ""]],
				["pei", ["pʰ", "ei", ""]],
				["peng", ["pʰ", "ɤ", "ŋ"]],
				["pen", ["pʰ", "ɤ", "n"]],
				["pian", ["pʰ", "iɛ", "n"]],
				["piao", ["pʰ", "iau", ""]],
				["pie", ["pʰ", "iɛ", ""]],
				["ping", ["pʰ", "i", "ŋ"]],
				["pin", ["pʰ", "i", "n"]],
				["pi", ["pʰ", "i", ""]],
				["po", ["pʰ", "o𓍱", ""]],
				["pou", ["pʰ", "ou", ""]],
				["pu", ["pʰ", "u", ""]],
				["qiang", ["tɕʰ", "iɑ", "ŋ"]],
				["qian", ["tɕʰ", "iɛ", "n"]],
				["qiao", ["tɕʰ", "iau", ""]],
				["qia", ["tɕʰ", "ia", ""]],
				["qie", ["tɕʰ", "iɤ", ""]],
				["qing", ["tɕʰ", "i", "ŋ"]],
				["qin", ["tɕʰ", "i", "n"]],
				["qiong", ["tɕʰ", "iu", "ŋ"]],
				["qi", ["tɕʰ", "i", ""]],
				["qiu", ["tɕʰ", "iɤu", ""]],
				["quan", ["tɕʰ", "ya", "n"]],
				["que", ["tɕʰ", "yɤ", ""]],
				["qun", ["tɕʰ", "y", "n"]],
				["qu", ["tɕʰ", "y", ""]],
				["ran", ["ʐ", "a", "n"]],
				["rang", ["ʐ", "ɑ", "ŋ"]],
				["rao", ["ʐ", "ɑu", ""]],
				["re5", ["ʐ", "ə", ""]],
				["re", ["ʐ", "ɤ", ""]],
				["ren", ["ʐ", "ɤ", "n"]],
				["reng", ["ʐ", "ɤ", "ŋ"]],
				["ri", ["ʐ", "ʅ", ""]],
				["rong", ["ʐ", "u", "ŋ"]],
				["rou", ["ʐ", "ou", ""]],
				["rua", ["ʐ", "ua", ""]],
				["ruan", ["ʐ", "ua", "n"]],
				["ru", ["ʐ", "u", ""]],
				["rui", ["ʐ", "uei", ""]],
				["run", ["ʐ", "uə", "n"]],
				["ruo", ["ʐ", "uo𓍱", ""]],
				["sai", ["s", "ai", ""]],
				["sang", ["s", "ɑ", "ŋ"]],
				["san", ["s", "a", "n"]],
				["sao", ["s", "ɑu", ""]],
				["sa", ["s", "ä", ""]],
				["seng", ["s", "ɤ", "ŋ"]],
				["sen", ["s", "ɤ", "n"]],
				["se5", ["s", "ə", ""]],
				["se", ["s", "ɤ", ""]],
				["sha", ["ʂ", "ä", ""]],
				["shai", ["ʂ", "ai", ""]],
				["shan", ["ʂ", "a", "n"]],
				["shang", ["ʂ", "ɑ", "ŋ"]],
				["shao", ["ʂ", "ɑu", ""]],
				["she5", ["ʂ", "ə", ""]],
				["she", ["ʂ", "ɤ", ""]],
				["shei", ["ʂ", "ei", ""]],
				["shen", ["ʂ", "ɤ", "n"]],
				["sheng", ["ʂ", "ɤ", "ŋ"]],
				["shi", ["ʂ", "ʅ", ""]],
				["shou", ["ʂ", "ɤu", ""]],
				["shua", ["ʂ", "ua", ""]],
				["shuai", ["ʂ", "uai", ""]],
				["shuan", ["ʂ", "ua", "n"]],
				["shuang", ["ʂ", "ua", "ŋ"]],
				["shu", ["ʂ", "u", ""]],
				["shui", ["ʂ", "uei", ""]],
				["shun", ["ʂ", "uə", "n"]],
				["shuo", ["ʂ", "uo𓍱", ""]],
				["si", ["s", "ɿ", ""]],
				["song", ["s", "u", "ŋ"]],
				["sou", ["s", "ou", ""]],
				["suan", ["s", "ua", "n"]],
				["sui", ["s", "uei", ""]],
				["sun", ["s", "uə", "n"]],
				["suo", ["s", "uo𓍱", ""]],
				["su", ["s", "u", ""]],
				["tai", ["tʰ", "ai", ""]],
				["tang", ["tʰ", "ɑ", "ŋ"]],
				["tan", ["tʰ", "a", "n"]],
				["tao", ["tʰ", "ɑu", ""]],
				["ta", ["tʰ", "ä", ""]],
				["teng", ["tʰ", "ɤ", "ŋ"]],
				["te5", ["tʰ", "ə", ""]],
				["te", ["tʰ", "ɤ", ""]],
				["tian", ["tʰ", "iɛ", "n"]],
				["tiao", ["tʰ", "iau", ""]],
				["tie", ["tʰ", "iɛ", ""]],
				["ting", ["tʰ", "i", "ŋ"]],
				["ti", ["tʰ", "i", ""]],
				["tong", ["tʰ", "u", "ŋ"]],
				["tou", ["tʰ", "ou", ""]],
				["tuan", ["tʰ", "ua", "n"]],
				["tui", ["tʰ", "uei", ""]],
				["tun", ["tʰ", "uə", "n"]],
				["tuo", ["tʰ", "uo𓍱", ""]],
				["tu", ["tʰ", "u", ""]],
				["wai", ["w", "ai", ""]],
				["wang", ["w", "ɑ", "ŋ"]],
				["wan", ["w", "a", "n"]],
				["wa", ["", "ua", ""]],
				["wei", ["w", "ei", ""]],
				["weng", ["", "u", "ŋ"]],
				["wen", ["", "u", "n"]],
				["wo", ["w", "o𓍱", ""]],
				["wu", ["", "u", ""]],
				["xia", ["ɕ", "ia", ""]],
				["xian", ["ɕ", "iɛ", "n"]],
				["xiang", ["ɕ", "iɑ", "ŋ"]],
				["xiao", ["ɕ", "iau", ""]],
				["xie", ["ɕ", "iɛ", ""]],
				["xi", ["ɕ", "i", ""]],
				["xin", ["ɕ", "i", "n"]],
				["xing", ["ɕ", "i", "ŋ"]],
				["xiong", ["ɕ", "iu", "ŋ"]],
				["xiu", ["ɕ", "iɤu", ""]],
				["xuan", ["ɕ", "ya", "n"]],
				["xue", ["ɕ", "yɛ", ""]],
				["xu", ["ɕ", "y", ""]],
				["xun", ["ɕ", "y", "n"]],
				["ya", ["", "ia", ""]],
				["yang", ["j", "ɑ", "ŋ"]],
				["yan", ["j", "ɑ", "n"]],
				["yao", ["j", "ɑu", ""]],
				["ye", ["j", "ɛ", ""]],
				["yi", ["", "i", ""]],
				["ying", ["", "i", "ŋ"]],
				["yin", ["", "i", "n"]],
				["yo", ["j", "ɔ", ""]],
				["yong", ["", "iʊ", "ŋ"]],
				["you", ["j", "əu", ""]],
				["yuan", ["", "ya", "n"]],
				["yue", ["", "yɛ", ""]],
				["yun", ["", "y", "n"]],
				["yu", ["", "y", ""]],
				["zai", ["ts", "ai", ""]],
				["zang", ["ts", "ɑ", "ŋ"]],
				["zan", ["ts", "a", "n"]],
				["zao", ["ts", "ɑu", ""]],
				["za", ["ts", "ä", ""]],
				["zei", ["ts", "ei", ""]],
				["zeng", ["ts", "ɤ", "ŋ"]],
				["zen", ["ts", "ɤ", "n"]],
				["ze5", ["ts", "ə", ""]],
				["ze", ["ts", "ɤ", ""]],
				["zhai", ["tʂ", "ai", ""]],
				["zhang", ["tʂ", "ɑ", "ŋ"]],
				["zhan", ["tʂ", "a", "n"]],
				["zhao", ["tʂ", "ɑu", ""]],
				["zha", ["tʂ", "ä", ""]],
				["zhei", ["tʂ", "ei", ""]],
				["zheng", ["tʂ", "ɤ", "ŋ"]],
				["zhen", ["tʂ", "ɤ", "n"]],
				["zhe5", ["tʂ", "ə", ""]],
				["zhe", ["tʂ", "ɤ", ""]],
				["zhi", ["tʂ", "ʅ", ""]],
				["zhong", ["tʂ", "u", "ŋ"]],
				["zhou", ["tʂ", "ou", ""]],
				["zhuai", ["tʂ", "uai", ""]],
				["zhuang", ["tʂ", "ua", "ŋ"]],
				["zhuan", ["tʂ", "ua", "n"]],
				["zhua", ["tʂ", "ua", ""]],
				["zhui", ["tʂ", "uei", ""]],
				["zhun", ["tʂ", "uə", "n"]],
				["zhuo", ["tʂ", "uo𓍱", ""]],
				["zhu", ["tʂ", "u", ""]],
				["zi", ["ts", "ɿ", ""]],
				["zong", ["ts", "u", "ŋ"]],
				["zou", ["ts", "ou", ""]],
				["zuan", ["ts", "ua", "n"]],
				["zui", ["ts", "uei", ""]],
				["zun", ["ts", "uə", "n"]],
				["zuo", ["ts", "uo𓍱", ""]],
				["zu", ["ts", "u", ""]]
			];
		_2060._2061 = new Map(_1670);
    }
	static _864(_3417,_2056)
	{
		_2056 = _2056.replaceAll("v","ü");
		_2056 = _2056.replace(/[0-9]/g, "");
		let _388;
		_388 = _2060._2061.get(_2056);
		_3417._2174 = _388[0];
		_3417._2175 = _388[1];
		_3417._2176 = _388[2];
		let _416;
		_416 = _3417._3537;

		
		switch (_3417._2175)
		{
			case "ai":
			case "ɑu":
			case "ou":
				_416._3656 = _3543._3659;
				_416._3698 = 1;
				_416._3699 = 0;
				_416._3700 = 0.3;
				break;
			case "ei":
				_416._3698 = 1;
				_416._3699 = 0;
				_416._3700 = 0.3;
			case "ia":
			case "iɛ":
			case "ua":
			case "uo":
			case "yɛ":
				_416._3656 = _3543._3660;
				break;
			case "iau":
			case "iɤu":
			case "uai":
			case "uei":
				_416._3698 = 2;
				_416._3699 = 1;
				_416._3700 = 0.3;
				_416._3656 = _3543._3662;
				break;
		}

		
		
		if (_3417._2174.length && _3417._2175[0].length)
		{
			let _3688, _3701;
			_3688 = _3417._2174;
			_3701 = _3417._2175[0];
			if (_3688 == _2167._3702 || _3688 == "tɕʰ" || _3688 == 'ʨ' || _3688 == "tɕ" || _3688 == 'ʥ' || _3688 == "dʑ" || _3688 == 'ɕ' || _3688 == 'ʑ')
			{
				if (_3701 == 'i' || _3701 == 'ɨ' || _3701 == 'ɪ')
				{
				}
				else if (_3701 == 'y')
				{
					switch (_3688)
					{
						case _2167._3702: case "tɕʰ": _3417._2174 = _2167._3703; break;
						case 'ʨ': case "tɕ": _3417._2174 = _2167._3704; break;
						case 'ʥ': case "dʑ": _3417._2174 = _2167._3705; break;
						case 'ɕ': _3417._2174 = _2167._3706; break;
						case 'ʑ': _3417._2174 = _2167._3707; break;
					}
				}
				else
					console.assert(0);
				
				
			}
		}

		
		if (_3417._2176 == 'n' || _3417._2176 == 'ŋ')
			_416._3542 = _3543._3544;
    }
}

_2060._1385();



// ---- _360/_415.js ----
﻿class _3513
{
	_2126 = false;
	_3571 = 0;
	
	
	
	
	_2173 = "";
	_2174 = "";
	_2175 = "";
	_2176 = "";
	_2177 = "";
	_3537 = new _3543();
	
	_2127 = "";
	_2150 = "";     
	_2149 = "";     
	_2147 = "";        
	_2153 = 0;  
	_2146 = 0;         
	_2152 = 0;  
	_2148 = false;  
	_2280 = new _3624();

	
	_3849 = false;
	_3850 = false;
	_3856 = false;
	_3851 = false;
	_3852 = true;
	_3853 = false;
	_3854 = false;
	_3857 = false;
	_3858 = false;
	_3855="";
	

	static _6144 = 1000;

	static _3556(_3510, _1051)
	{
		if (_1051 + 1 >= _3510.length || _3510[_1051 + 1]._2146 == 0)
			return true;
		return false;
	}
	_2759(_415)
	{
		this._2280._2759(_415._2280)
		for (let key in this)
			if (this[key] !== this._2280)
				this[key] = _415[key];
	}
	_6145(_415)
	{
		if (this._2147 != _415._2147)
			return false;
		if (this._2153 != _415._2153)
			return false;
		if (this._2146 != _415._2146)
			return false;
		return true;
	}
	_6146(_415)
	{
		if (this._2147 != _415._2147)
			return false;
		if (this._2146 != _415._2146)
			return false;
		if (this._2127 != _415._2127)
			return false;
		if (this._2150 != _415._2150)
			return false;
		if (this._2149 != _415._2149)
			return false;
		return true;

	}
	_5980()
	{
		if (_870._1752(this._2147) && !this._2126 && this._2146!=0)
			return "-";
		return "";
    }
	_2190()
	{
		
		if (_870._1752(this._2147) && !this._2126 && !this._2148)
			return "-";
		return "";
	}

	_3843(_6147=true)
	{
		let _3778 = _2167._5427(this._2173);
		let _3779 = _2167._5427(this._2174);
		let _3780 = _2167._5427(this._2175);
		let _3781 = _2167._5427(this._2176);
		let _3782 = _2167._5427(this._2177);
		[_3779, _3780] = _5885._5886(_3779, _3780);
		if (_6147)
		{
			if (this._3851)
				_3782 = "";
			else if (this._3850)
				_3782 = _870._1654(_3782, _3782.length - 1);
			if (this._3854)
			{
				if (_3779)
					console.assert(0);
				_3779 = this._3855 + _3779;
			}
			if (this._3858)
				_3778 = "";
		}
		return [_3778, _3779, _3780, _3781, _3782];
	}
	_6148()
	{
		let _3778, _3779, _3780, _3781, _3782;
		[_3778, _3779, _3780, _3781, _3782] = this._3843();
		let _6149;
		_6149 = _3778 + _3779 + _3780 + _3781 + _3782;
		if (_6149.length == 0)
			return null;
		let _6150;
		_6150 = _6149[0];
		let _1650;
		_1650 = _6150;
		if (_3778.length == 0 && _3780.length != 0 && _6150 == _3779[0])
		{
			switch (_6150)
			{
				case 'b': _1650 = _2167._3862; break;
				case 'd': _1650 = _2167._3863; break;
				case 'g': _1650 = _2167._3864; break;
				default: _1650 = _2167._5878(_6150, _3780[0]); break;
			}
		}
		return _1650;
    }
	_6151()
	{
		let _3778, _3779, _3780, _3781, _3782;
		[_3778, _3779, _3780, _3781, _3782] = this._3843();
		let _6149;
		_6149 = _3778 + _3779 + _3780 + _3781 + _3782;
		if (_6149.length == 0)
			return null;
		let _1650;
		_1650 = _6149[_6149.length - 1];
		if (_3782.length == 0 && _3780.length != 0 && _1650 == _3781)
			_1650 = _2167._5572(_1650, _3780[_3780.length - 1], this._3537);
		return _1650;
	}

	static _6139(_6152, _3779, _3780, _3781, _416)
	{

		
		
		
		for (let _6153 = 0; _6153 < _3779.length; _6153++)
			_5574._6154(_6152, _3779[_6153], _3780);

		
		
		_5574._6155(_6152, _3779[_3779.length - 1], _3780[0]);

		
		
		_5574._6156(_6152, _3779[_3779.length - 1], _3780[0])

		
		_5574._6157(_6152, _3779[_3779.length - 1], _3780[0]);


		
		
		
		
		_5574._6158(_6152, _3779[_3779.length - 1], _3780[0]);

		
		
		
		
		_5574._6159(_6152, _3779[_3779.length - 1], _3780[0]);

		
		
		
		_5574._6160(_6152, _3779, _3780);

		
		
		

		
		
		_5574._6161(_6152, _3779, _3780);

		
		
		_5574._6162(_6152, _3779, _3780);


		
		
		
		
		
		
		
		
		
		
		
		if (_3780)
		{
			_5574._6163(_6152, _3779, _3780[0]);
			_6114._6164(_6152, 0, _416);
			for (let _6165 = 1; _6165 < _3780.length; _6165++)
			{
				_5574._6166(_6152, _3780[_6165]);
				_6114._6164(_6152, _3780, _6165, _416);
			}
			if (_416)
				_3634._3650(_6152, _416);
			
		}

		
		
		
		
		
		
		
		
		
		
		
		
		_5574._6167(_6152, _3779, _3780);
		_5574._6168(_6152, _3779, _3780);


		_5574._6169(_6152, _3781, _416);
	}

	_6142(_2512, _2485)
	{
		let _2279;
		_2279 = this._2280;

		let _390;
		_390 = _2512[_2485];
		let _415;
		_415 = _390._2586;

		let _3778, _3779, _3780, _3781, _3782;
		[_3778, _3779, _3780, _3781, _3782] = _415._3843();

		let _2286 = _2279._2287;
		_2286._3592 = "过度声带音";
		_2286._2288 = false;

		if (!_3780)
		{
			if (_3778 || _3781 || _3782)
				console.assert(0);
			if (_3779.length != 1)
				console.assert(0);
			_2279._2283.length = 0;
			_2279._2284.length = 0;
			let _6170;
			_6170 = null;
			if (_2485 - 1 >= 0)
			{
				let _2559;
				_2559 = _2512[_2485 - 1];
				let _6171;
				_6171 = _2559._2586;
				let _6172;
				_6172 = _6171._2280;
				if (_6172._2285.length == 0)
					if (_6172._2284.length)
						_6170 = _6172._2284[_6172._2284.length - 1];
			}
			_5574._6173(_2279._2284, _6170, _3779);
			_2279._2285.length = 0;
		}
		else
		{
			_2279._2283.length = 0;
			_6174._6175(_2279._2283, null, _3778,null,null);

			let _6152 = _2279._2284;
			_6152.length = 0;

			
			let _6176;
			_6176 = null;
			if (_3779.length >= 2)
			{
				let _6177 = _870._1654(_3779, 2);
				if (_6177 == "p" + _2167._3820 || _6177 == "pl" || _6177 == "k" + _2167._3820 || _6177 == "kl")
				{
					let _6178, _6179;
					_6178 = _3779[0];
					_6179 = _3779[1];
					_3779 = _870._1788(_3779, _3779.length - 1);
					_6176 = _6174._6180(_6178, _6179);
				}
			}

			_3513._6139(_6152, _3779, _3780, _3781, this._3537);

			if (_6176)
			{
				if (_6152.length)
				{
					let _6181;
					_6181 = _6176[_6176.length - 1];
					let _6182;
					_6182 = _6152[0];
					_6181._2294 = _6182._2291;
					_6181._3594 = true;
					_6182._3593 = true;
				}
				_6152.splice(0, 0, ..._6176);
			}
			
			
			
			{
				let _6183;
				_6183 = _3513._6144;
				let _6184;
				_6184 = 0;
				let _6185;
				let _6186 = 0, _6187 = 1, _3189 = 2;
				for (let _2281 = 0; _2281 < _3189; _2281++)
				{
					for (let _1051 = 0; _1051 < _6152.length; _1051++)
					{
						let _362 = _6152[_1051];
						if (_362._3615())
						{
							let _6188 = 1, _6189 = 2;
							function _6190()
							{
								
								if (_362._2294 == 'ŋ')
									return _6189;
								else if (_362._2291 == 'ŋ')
									return _6188;

								
								
								if (_362._2294 == 'm' || _362._2291 == 'm')
									return _6188;

								
								function _6191(_388)
								{
									if (_388 == 'ռ' || _388 == 'ᵰ')
										return true;
									return false;
								}
								if (_6191(_362._2291) || _6191(_362._2294))
									return _6189;
								
								if (_362._2291 == '𝓃' || _2167._5561(_362._2291))
									return _6188;

								
								if (_2167._5529(_362._2291))
									return _6188;

								if (_362._3592 == "爆破声带音" || _362._3592 == "_9755" || _362._3592 == "浊辅音过度到元音")
									return _6188;
								return _6189;
							}
							if (_6190() == _6188)
							{
								if (_2281 == _6186)
									_6183 -= _362._3587;
							}
							else
							{
								if (_2281 == _6186)
									_6184 += _362._3587;
								else if (_2281 == _6187)
									_362._3587 *= _6185;
							}
							
						}
					}
					if (_2281 == _6186)
						_6185 = _6183 / _6184;
				}
			}

			_2279._2285.length = 0;

			let _6192;
			_6192 = null;
			if (_6152.length)
				_6192 = _6152[_6152.length - 1];

			let _6193;
			_6193 = null;
			if (_1230._6194(_2512, _2485, "_1795"))
			{
				if (_2485 + 1 < _2512.length)
				{
					let _6195;
					_6195 = _2512[_2485 + 1];
					let _6196;
					_6196 = _6195._2586;
					_6193 = _6196._6148();
				}
			}
			_6174._6175(_2279._2285, _2286, _3782, _6192,_6193);
		}

		
		this._6197(_2512, _2485, "_1794");
		this._6197(_2512, _2485, "_1795");
		
		
		
		
		

		{
			let _6198;
			_6198 = _2279._2283.concat(_2279._2284, _2279._2285);
			if (_2279._2287._2288)
				_6198.push(_2279._2287);

			
			
			for (let _6199 = 0; _6199 < _6198.length; _6199++)
			{
				let _362 = _6198[_6199];
				if (_2167._5852(_362._2291)._6200 != _2167._5852(_362._2294)._6200)
					console.assert(0);
			}
			

			for (let _6199 = 0; _6199 < _6198.length; _6199++)
			{
				let _362 = _6198[_6199];
				if (_362._3609())
					if (_362._3597 < _362._3587)
						_362._3597 = _362._3587;
				if (_362._3612() || _362._3611())
					if (_362._3599 < _362._3587)
						_362._3599 = _362._3587;
			}
		}

	}
	_6201(_415)
	{
		if (this._2173 == _415._2173 && this._2174 == _415._2174 && this._2175 == _415._2175 && this._2176 == _415._2176 && this._2177 == _415._2177)
			return true;
		return false;
    }
	
	_6197(_2512, _2485, _6202)
	{
		if (!_1230._6194(_2512, _2485, _6202))
		{
			
			
			
			let _6203, _6204, _2286;
			[_6204, _6203, _2286] = _6205._6206(this._2280, _2512, _2485, _6202);
			if (_6203)
				_6203._3594 = false;
			if (_2286)
			{
				_2286._3592 = "过度声带音";
				_2286._2288 = false;
			}
			if (_6204)
				_6204._3593 = false;
			return false;
		}
		if (!_6205._6207(this._2280, _2512, _2485, _6202))
		{
			let _6208;
			_6208 = _6205._6209(this._2280, _2512, _2485, _6202);
			if (!_6205._6210(this._2280, _2512, _2485, _6202))
				if (!_6208)
					if (!_6205._6211(this._2280, _2512, _2485, _6202))
						return _6205._6212(this._2280, _2512, _2485, _6202);
		}
	}
}



// ---- _360/_416.js ----
﻿class _3543
{
    
    
    
    static _3657 = 1;
    static _3658 = 2;
    static _3659 = 3;
    static _3660 = 4;
    static _3661 = 5;
    static _3662 = 6;
    static _3663 = 7;
    static _3664 = 8;
    _3656;

    _3698 = -1;
    _3699 = -1;
    _3700 = 0;



    static _6213 = 0;
    static _3544 = 1;
    _3542 = _3543._6213;
}



// ---- _360/_417.js ----
﻿class _6114
{
	static _6214(_2282, _3786)
	{
		let _362 = new _3583();
		_2282.push(_362);
		_362._2291 = _3786;
		_362._2294 = _3786;
		_362._3587 = 500;
		let _5871;
		_5871 = _2167._5852(_3786);
		_362._3592 = _5871._3859;
		_362._3593 = false;
		_362._3594 = false;
		return _362;
	}
	static _6215 =
		[
			
			
			["_9840", "过度到附属独立浊辅音_然后过度"],
			
			["_9841", "附属独立浊辅音_然后过度"],
			
			
			["_9842", "过度到附属独立浊辅音_后跟两个浊辅音_然后过度"],
			
			["_9843", "附属独立浊辅音_后跟浊辅音1_然后过度"],
			
			["_9844", "附属独立浊辅音_后跟浊辅音2_然后过度"],



			
			
			["_9845", "附属爆破浊辅音_然后过度"],
			
			
			["_9846", "附属爆破浊辅音_后跟元音_然后过度"],

			
			
			["_9847", "附属爆破浊辅音_后跟浊辅音_然后过度"],
			
			
			["_9848", "附属爆破浊辅音_后跟元音_后跟浊辅音_然后过度"],

			
			
			
			
			["_9849", "附属跟随者浊辅音_然后过度"],



			
			
			["_9850", "附属破擦声带音没有元音_然后过度"],
			
			
			["_9851", "附属破擦声带音后跟元音_然后过度"],
			
			["_6435", "附属不送气破擦音后部_然后过度"]
		];
	static _6216(_6217)
	{
		for (let _1051 = 0; _1051 < this._6215.length; _1051++)
		{
			let _6218 = this._6215[_1051];
			if (_6218[1] == _6217)
				return _6218[0];
		}
		return null;
	}
	static _6219(_6220)
	{
		for (let _1051 = 0; _1051 < this._6215.length; _1051++)
		{
			let _6218 = this._6215[_1051];
			if (_6218[0] == _6220)
				return _6218[1];
		}
		return null;
	}
	static _6131(_6221)
	{
		for (let _1051 = 0; _1051 < this._6215.length; _1051++)
		{
			let _6218 = this._6215[_1051];
			if (_6218[0] == _6221)
				return true;
			if (_6218[1] == _6221)
				return true;
		}
		return false;
	}
	
	
	static _6222(_6223, _6224)
	{
		let _6225 = _6223._3604;
		let _6226 = _6224._3604;
		[_6225._6227, _6225._6228] = _3605._6229(_6225._6227, _6225._6228, _6226._6230, _6226._6231);
		_6225._6232 = _6226._6233;
	}
	static _6234(_6223, _6224)
	{
		let _6225 = _6223._3604;
		let _6226 = _6224._3604;
		[_6226._6230, _6226._6231] = _3605._6229(_6226._6230, _6226._6231,_6225._6227, _6225._6228);
		_6226._6233=_6225._6232;
	}
	static _6235(_6223)
	{
		let _6225 = _6223._3604;
		if (_6225._6232 != 0)
		{
			_6225._6227 = -0.2;
			_6225._6228 = 0;
			_6225._6232 = 0;
		}
	}
	static _6236(_2279)
	{
		
		let _6130;
		_6130 = _2279._2285;
		for (let _1051 = 0; _1051 < _6130.length; _1051++)
		{
			let _362 = _6130[_1051];
			if (_6114._6131(_362._3592))
				return _362;
		}
		return null;
    }
	static _6115(_2279)
	{
		let _6237;
		if (!(_6237 = this._6236(_2279)))
			return;
		_6114._6222(_6237, _2279._2287);
	}
	static _6132(_2279)
	{
		let _6237;
		if (!(_6237 = this._6236(_2279)))
			return;
		_6114._6234(_6237, _2279._2287);
	}
	static _6238(_2279)
	{
		let _6237;
		if (!(_6237 = this._6236(_2279)))
			return;
		_6114._6235(_6237);
	}
	static _6164(_6152, _6239, _6240, _416)
	{
		if (!_416)
			return;
		let _6241;
		_6241 = _416._3698;
		if (_6241 == -1)
			return;
		let _6242;
		_6242 = _416._3699;
		if (_6242 == -1)
			return;
		let _6243;
		_6243 = _6239[_6242];
		let _5957;
		_5957 = _416._3700;
		if (_5957 == 0)
			return;
		let _6041;
		_6041 = _6152[_6152.length - 1];
		if (_6240 == _6241)
		{
			if (_6240 == 0)
			{
				_6041._2292 = _6243;
				_6041._3584 = _5957;
			}
			else
			{
				_6041._2295 = _6243;
				_6041._3586 = _5957;
			}
		}
	}
}



// ---- _360/_418.js ----
﻿class _5574
{
	
	static _6244(_2282, _6245)
	{
		let _6246;
		_6246 = _2167._5416(_6245);
		let _362;
		_362 = _6114._6214(_2282, _6246);
		_362._3587 *= 0.2;
		_362._3599 = _362._3587 * 2;
		_362._3604._6247();
		_362._3604._2414(0.2);
	}

	static _6248(_2282, _6249, _6250)
	{
		if (_6249 != 'b' && _6249 != 'd' && _6249 != 'g')
			return false;
		_5574._6244(_2282, _6249);
		
		return true;
	}
	
	
	static _6251(_2282, _5875, _6250)
	{
		if (_5875 != 'p' && _5875 != 'f' && _5875 != 't' && _5875 != 'k')
			if (_5875 != 'b' && _5875 != 'd' && _5875 != 'g')
				return false;
		let _3642;
		_3642 = _6250[0];
		let _6252;
		switch (_5875)
		{
			case 'p':
			case 'b':
				_6252 = _2167._5801(_3642);
				break;
			case 'f':
				_6252 = _2167._5815(_3642);
				break;
			case 't':
			case 'd':
				_6252 = _2167._5826(_3642);
				break;
			case 'k':
			case 'g':
				_6252 = _2167._5839(_3642);
				break;
		}
		let _362;
		_362 = _6114._6214(_2282, _6252);
		if (_2167._5431(_5875))
			_362._3587 = 350;
		else
		{
			if (_5875 == 'p' || _5875 == 'b')
				_362._3587 = 7;
			else if (_5875 == 't' || _5875 == 'd')
				_362._3587 = 10;
			else if (_5875 == 'k' || _5875 == 'g')
				_362._3587 = 18;
			else
				_362._3587 = 33;
		}
		_3634._3636(_362);
		return true;
    }

	
	
	
	
	
	
	static _6253(_2282, _5875, _6250)
	{
		if (_5875 != _2167._3821 && _5875 != _2167._3822 && _5875 != _2167._3823 && _5875 != 'h' && _5875 != 'x' && _5875 != _2167._3824 && _5875 != _2167._3825 && _5875 != _2167._3885 && _5875 != _2167._3818 && _5875 != _2167._3702 && _5875 != _2167._3703)
			return false;
		let _3642;
		_3642 = _6250[0];
		let _6254, _6255;
		switch (_5875)
		{
			case _2167._3821:
				_6254 = _2167._5576(_3642);
				_6255 = _2167._5578(_3642);
				break;
			case _2167._3822:
				_6254 = _2167._5584(_3642);
				_6255 = _2167._5585(_3642);
				break;
			case _2167._3823:
				_6254 = _2167._5591(_3642);
				_6255 = _2167._5592(_3642);
				break;
			case 'h':
				_6254 = _2167._5598(_3642);
				_6255 = _2167._5599(_3642);
				break;
			case 'x':
				_6254 = _2167._5605(_3642);
				_6255 = _2167._5606(_3642);
				break;
			case _2167._3824:
				_6254 = _2167._5624(_3642);
				_6255 = _2167._5621(_3642);
				break;
			case _2167._3825:
				_6254 = _2167._5411; 
				_6255 = _2167._5410;
				break;
			case _2167._3885:
				_6254 = _2167._5723(_3642);
				_6255 = _2167._5720(_3642);
				break;
			case _2167._3818:
				_6254 = _2167._5399;
				_6255 = _2167._5400;
				break;
			case _2167._3702:
				_6254 = _2167._5404;
				_6255 = _2167._5406;
				break;
			case _2167._3703:
				_6254 = _2167._5405;
				_6255 = _2167._5407;
				break;
		}
		let _362;
		_362 = _6114._6214(_2282, _6254);
		_362._2294 = _6255;
		if (_5875 == _2167._3821)
			_362._3587 = 132;
		else if (_5875 == _2167._3823) 
			_362._3587 = 258;
		else if (_5875 == _2167._3824 || _5875 == _2167._3825 || _5875 == _2167._3885 || _5875 == _2167._3818 || _5875 == _2167._3702 || _5875 == _2167._3703)
			_362._3587 = 520;
		else
			_362._3587 = 374;
		_3634._3636(_362);
		if (_5875 == _2167._3821)
		{
			let _2413;
			if (_3642 == 'a' || _3642 == 'ä' || _3642 == 'ɑ' || _3642 == 'ʌ' || _3642 == 'ɒ')
				_2413 = 0.1358 * 1.2;
			else if (_3642 == 'ɤ' || _3642 == 'ə' || _3642 == 'ɜ' || _3642 == 'ɐ')
				_2413 = 0.1358 * 2.2;
			else if (_3642 == 'o' || _3642 == 'o̞' || _3642 == 'ɵ' || _3642 == 'ɔ')
				_2413 = 0.1358 * 2.65;
			else if (_3642 == 'ɛ' || _3642 == 'e̞' || _3642 == 'æ')
				_2413 = 0.1358 * 2.2;
			else if (_3642 == 'u' || _3642 == 'ʊ' || _3642 == 'ʋ')
				_2413 = 0.1358 * 0.45 * 1.7;
			else if (_3642 == 'i' || _3642 == 'ɨ' || _3642 == 'ɪ')
				_2413 = 0.1358;
			else
				_2413 = 0.1358;
			_362._3585 = _2413;
		}
		return true;
	}
	
	static _6256(_2282, _3688, _6250)
	{
		let _6257;
		let _3642;
		_3642 = _6250[0];
		_6257 = _2167._5525(_3642, _3688);
		if (_6257)
		{
			let _362;
			_362 = _6114._6214(_2282, _6257);
			_362._3587 = 350;
			return true;
		}
		return false;
	}
	static _6258(_2282, _3688, _6250)
	{
		if (_3688 != 'ɾ' && _3688 != 'ɺ')
			return false;
		let _3642;
		_3642 = _6250[0];
		let _6259;
		_6259 = _3688;
		if (_3688 == 'ɺ')
			_6259 = _2167._5558(_3642);
		let _362;
		_362 = _6114._6214(_2282, _6259);
		_362._3587 = 150;
		return true;
    }
	static _6260(_2282, _3688, _6250)
	{
		if (_3688 != 'l' &&  _3688 != 'n' && _3688 != 'm' && _3688 != 'ð' && _3688 != 'z' && _3688 != 'ʒ' && _3688 != 'ʐ' && _3688 != 'ɹ' && _3688 != _2167._3820  && _3688 != 'v')
			return false;
		let _3642;
		_3642 = _6250[0];
		let _6259;
		let _6261;
		_6261 = "";
		if (_3688 == 'l')
			_6259 = _2167._5556(_3642);
		else if (_3688 == 'n')
			_6259 = _2167._5559(_3642);
		else if (_3688 == 'm')
			_6259 = _2167._5564(_3642);
		else if (_3688 == 'ð')
		{
			if (_2167._5450(_3642))
			{
				_6259 = _2167._3879;
				_6261 = _2167._3878;
			}
			else
			{
				_6259 = _3688;
				_6261 = 'θ';
			}
		}
		else if (_3688 == 'z')
		{
			if (_2167._5450(_3642))
			{
				_6259 = _2167._3872;
				_6261 = _2167._3876;
			}
			else
			{
				_6259 = _3688;
				_6261 = 's';
			}
		}
		else if (_3688 == 'ʒ')
		{
			if (_2167._5450(_3642))
			{
				_6259 = _2167._3881;
				_6261 = _2167._3880;
			}
			else
			{
				_6259 = _3688;
				_6261 = 'ʃ';
			}
		}
		else if (_3688 == 'ʐ')
		{
			if (_2167._5450(_3642))
			{
				_6259 = _2167._3874;
				_6261 = _2167._3877;
			}
			else
			{
				_6259 = _3688;
				_6261 = 'ʂ';
			}
		}
		else if (_3688 == 'ɹ')
		{
			if (_2167._5450(_3642))
			{
				_6259 = _2167._3820;
				
			}
			else
			{
				_6259 = _3688;
				
			}
		}
		else if (_3688 == _2167._3820)
		{
			_6259 = _2167._5617(_3642);
			
		}
		else if (_3688 == 'v')
		{
			_6259 = _2167._5612(_3642);
			_6261 = _2167._5614(_3642);
		}
		let _362;
		_362 = _6114._6214(_2282, _6259);
		if (_6261)
			_362._2293 = _6261;
		if (_3688 == 'n')
			_362._3587 = 273;
		else if (_2167._3620(_3688))
			_362._3587 = 130;
		else
			_362._3587 = 100;
		return true;
	}
	static _6262(_2282, _3688, _6250)
	{
		if (_3688 != 'θ' && _3688 != 's' && _3688 != 'ʃ' && _3688 != 'ʂ')
			return false;
		let _3642;
		_3642 = _6250[0];
		if (!_2167._5450(_3642))
			return false;
		let _6259;
		_6259 = _2167._5537(_3688);
		let _362;
		_362 = _6114._6214(_2282, _6259);
		return true;
	}
	static _6263(_2282, _3688, _6250)
	{
		if (_3688 != 'ʦ' && _3688 != 'ʧ' && _3688 != _2167._3866 && _3688 != 'ʨ' && _3688 != _2167._3704 && _3688 != 'ʣ' && _3688 != 'ʤ' && _3688 != _2167._3867 && _3688 != 'ʥ' && _3688 != _2167._3705 && _3688 != _2167._3865 && _3688 != _2167._3819)
			return false;
		let _3642;
		_3642 = _6250[0];
		let _6264;
		switch (_3688)
		{
			case 'ʦ': case 'ʣ': _6264 = _2167._5729(_3642); break;
			case 'ʧ': case 'ʤ': _6264 = _2167._5413; break;
			case _2167._3866: case _2167._3867: _6264 = _2167._5735(_3642); break;
			case 'ʨ': case 'ʥ': _6264 = _2167._5395; break;
			case _2167._3704: case _2167._3705: _6264 = _2167._5396; break;
			case _2167._3865: case _2167._3819: _6264 = _2167._5402; break;
		}
		let _362;
		_362 = _6114._6214(_2282, _6264);
		_362._3587 = 33;
		return true;
	}
	
	
	static _5575(_2282, _6265, _416)
	{
		if (!_2167._5434(_6265))
			return false;
		
		let _6266;
		if (_2282.length)
		{
			let _6267;
			_6267 = _2282[_2282.length-1];
			_6266 = _6267._2294;
		}

		if (_6265 == "m" )
		{
			
			if (_416._3542 != _3543._6213)
				console.assert(0);
			let _6268;
			_6268 = _2167._5566(_6266);
			let _6269;
			_6269 = _2282[_2282.length - 1];
			_6269._3594 = true;
			_6114._6214(_2282, _6268);
			let _6270;
			_6270 = _2282[_2282.length - 1];
			_6270._2291 = _6269._2294;
			_6270._3587 *= 0.2;
			_6270._3593 = true;
			_6270._3594 = true;
			let _6271;
			_6271 = _6114._6214(_2282, _6268);
			_6271._3587 *= 0.5;
			_6271._3593 = true;
		}
		else if (_6265 == "n")
		{
			if (_416._3542 == _3543._6213)
			{
				
				
				let _6269;
				_6269 = _2282[_2282.length - 1];
				_6269._3594 = true;
				let _5570 ='ռ';
				let _5571 ='ᵰ';
				let _6272;
				_6272 = _6114._6214(_2282, _5570);
				_6272._2291 = _6269._2294;
				_6272._3593 = true;
				_6272._3594 = true;
				_6272._3587 = 150;
				let _3648;
				_3648 = _6114._6214(_2282, _5571);
				_3648._2291 = _5570;
				_3648._3593 = true;

			}
			else 
			{
				
				
				let _5570;
				let _5571;
				[_5570, _5571] = _2167._5568(_6266);
				_5574._6273(_2282, _5570);
				let _3647;
				_3647 = _2282[_2282.length - 1];
				_3647._3594 = true;
				_5574._6273(_2282, _5571);
				let _3648 = _2282[_2282.length - 1];
				_3648._2291 = _5570;
				_3648._3593 = true;
				_3634._3645(_6266, _3647, _3648);
			}
        }
		else if (_6265 == "ŋ")
		{
			if (_416._3542 == _3543._6213)
			{
				
				let _6269;
				_6269 = _2282[_2282.length - 1];
				_6269._3594 = true;
				let _6270;
				_6270 = _6114._6214(_2282, 'ŋ');
				_6270._2291 = _6269._2294;
				_6270._3593 = true;
				_6270._3594 = true;
				_6270._3587 = 150;
				let _3640 = _6114._6214(_2282, _6265);
				_3640._3593 = true;
				_3640._3587 = 300;
			}
			else 
			{
				
				if (_2167._5450(_6266))
					_6265 = _2167._3641;
				_5574._6273(_2282, _6265);
				_3634._3639(_2282);
			}
		}
		return true;
	}
	
	static _6173(_2282, _6170, _6265)
	{
		if (!_2167._5434(_6265))
			return false;
		if (_6170 == null)
		{
			if (_6265 == "n")
			{
				
				
				let _5570 = 'ռ';
				let _5571 = 'ᵰ';
				let _3648;
				_3648 = _6114._6214(_2282, _5571);
				_3648._2291 = _5570;
			}
			else
				_6114._6214(_2282, _6265)
			return true;
		}
		if (_6265 == "m")
		{
			_6170._3594 = true;
			let _6270;
			_6270 = _6114._6214(_2282, _6265);
			_6270._2291 = _6170._2294;
			_6270._3587 *= 0.2;
			_6270._3593 = true;
			_6270._3594 = true;
			let _6271;
			_6271 = _6114._6214(_2282, _6265);
			_6271._3593 = true;
		}
		else if (_6265 == "n")
		{
			
			
			let _5570 = 'ռ';
			let _5571 = 'ᵰ';
			let _6272;
			_6272 = _6114._6214(_2282, _5570);
			_6272._2291 = _6170._2294;
			_6272._3593 = true;
			_6272._3594 = true;
			_6272._3587 = 150;
			let _3648;
			_3648 = _6114._6214(_2282, _5571);
			_3648._2291 = _5570;
			_3648._3593 = true;
		}
		else
		{
			let _6270;
			_6270 = _6114._6214(_2282, _6265);
			_6270._2291 = _6170._2294;
			_6270._3593 = true;
		}
		return true;
	}

	
	
	
	
	static _6154(_2282, _3688, _6250)
	{
		if (_3688.length == 0)
			return;
		console.assert(_3688.length == 1);
		
			if (!_5574._6248(_2282, _3688, _6250))
				if (!_5574._6251(_2282, _3688, _6250))
					if (!_5574._6253(_2282, _3688, _6250))
						if (!_5574._6256(_2282, _3688, _6250))
							if (!_5574._6258(_2282, _3688, _6250))
								if (!_5574._6260(_2282, _3688, _6250))
									if (!_5574._6262(_2282, _3688, _6250))
										if (!_5574._6263(_2282, _3688, _6250))
											_6114._6214(_2282, _3688);
	}
	
	
	static _6155(_2282, _6274, _6275)
	{
		if (_2282.length <= 0)
			return false;
		if (!_6275)
			return false;
		let _6276;
		_6276 = _6274[_6274.length - 1];
		let _6277;
		_6277 = _6275[0];
		if (!(_2167._5557(_6276) ||  _2167._5560(_6276) || _2167._5565(_6276)))
			return false;
		
		
		
		
		let _6278 = _2282[_2282.length - 1];
		_6278._3594 = true;
		let _6270 = _6114._6214(_2282, _6277);
		_6270._2291 = _6278._2294;
		_6270._3592 = "浊辅音过度到元音";
		_6270._3587 = 100;
		if (_2167._5557(_6276))
			_3634._3635(_6270);
		else
			_3634._3636(_6270);
		_6270._3593 = true;
		

		let _6279;
		if (_2167._5560(_6276) && (_6279 = _2167._5563(_6277)))
		{
			
			
			let _6280;
			_6280 = _6270._3587;
			_6270._3587 *= 0.6;
			_6278._3587 *= 0.6;
			_6270._2294 = _6279;
			_6270._3594 = true;

			
			let _6281 = _6114._6214(_2282, _6270._2294);
			_6281._2294 = _6277;
			_6281._3592 = "浊辅音过度到元音";
			_6281._3587 = _6280*1.2;
			_6281._3588 = _6270._3588;
			_6281._3589 = _6270._3589;
			_6281._3590 = _6270._3590;
			_6281._3591 = _6270._3591;
			_6281._3593 = true;
			

			
			
			
			
			
			
			
			
		}
		return true;
	}
	
	
	static _6156(_2282, _6274, _6275)
	{
		if (_2282.length <= 0)
			return false;
		if (!_6275)
			return false;
		let _6276;
		_6276 = _6274[_6274.length - 1];
		if (!(_6276 == 'ð' || _6276 == 'z' || _6276 == 'ʒ' || _6276 == 'ʐ' || _6276 == 'ɹ' || _6276 == _2167._3820))
			return false;
		let _6277;
		_6277 = _6275[0];
		if (_6276 == "z" && _6277 == "ɿ")
			return false;
		if (_6276 == "ʐ" && _6277 == "ʅ")
			return false;

		if (_2167._5450(_6277))
			if (!_2167._5447(_6276))
				_6276 = _2167._5537(_6276);

		let _6282;
		switch (_6276)
		{
			case 'ð': _6282 = 'ᵭ'; break;
			case _2167._3879: _6282 = _2167._3883; break;

			case 'z': _6282 = _2167._3860; break;
			case _2167._3872: _6282 = _2167._3873; break;

			case 'ʒ': _6282 = 'Ȝ'; break;
			case _2167._3881: _6282 = _2167._3884; break;

			case 'ʐ': _6282 = 'ɀ'; break;
			case _2167._3874: _6282 = _2167._3875; break;

			case 'ɹ': _6282 = 'ر'; break;
			case _2167._3820: _6282 = _2167._5619(_6277); break;
		}

		if (_6276 == _2167._3820)
			_6276 = _2167._5617(_6277);

		let _6283 = _2282[_2282.length - 1];
		_6283._3594 = true;

		let _6284 = _6114._6214(_2282, _6276);
		_6284._3592 = "浊辅音过度到元音";
		_6284._2294 = _6282;
		_6284._3593 = true;
		_6284._3587 = 80;
		_3634._3636(_6284);
		_6284._3594 = true;

		let _6270 = _6114._6214(_2282, _6282);
		_6270._2294 = _6277;
		_6270._3592 = "浊辅音过度到元音";
		_6270._3587 = 180;
		_3634._3636(_6270);
		_6270._3593 = true;
		

		return true;
	}
	
	static _6157(_2282, _6274, _6275)
	{
		if (_2282.length <= 0)
			return false;
		if (!_6275)
			return false;
		let _6276;
		_6276 = _6274[_6274.length - 1];
		let _6277;
		_6277 = _6275[0];
		if (_6276 == "v")
			_6276 = _2167._5612(_6277);
		
		if (_2167._5565(_6276))
			return false;
		if (!((_2167._5434(_6276) && _6276 != 'n') || _2167._5530(_6276) || _6276 == 'β'))
			return false;
		
		let _6283 = _2282[_2282.length - 1];
		_6283._3594 = true;
		let _6270 = _6114._6214(_2282, _6277);
		_6270._2291 = _6276;
		_6270._3592 = "浊辅音过度到元音";
		if (_2167._5434(_6276))
		{
			if (_6276 == 'm')
				_6270._3587 = 100;
			else
				_6270._3587 = 200;
		}
		else
			_6270._3587 = 100;
		_3634._3636(_6270);
		_6270._3593 = true;
		
		return true;
	}

	
	
	
	
	static _6159(_6152, _6285, _6286)
	{
		if (_6285 != _2167._3825 && _6285 != _2167._3702 && _6285 != _2167._3703 && _6285 != _2167._3824 && _6285 != _2167._3885 &&
			_6285 != 'ʦ' && _6285 != 'ʧ' && _6285 != _2167._3866 && _6285 != 'ʨ' && _6285 != _2167._3704 &&
			_6285 != 'ʣ' && _6285 != 'ʤ' && _6285 != _2167._3867 && _6285 != 'ʥ' && _6285 != _2167._3705 &&
			_6285 != _2167._3865 && _6285 != _2167._3819 && _6285 != _2167._3818)
			return false;
		let _6287, _6288;
		_6287 = _6152[_6152.length - 1]._2294;
		switch (_6285)
		{
			case _2167._3824:
				if (_6286 == 'ɿ')
					_6288 = 'ɿ';
				else
					_6288 = _2167._5627(_6286);
				break;
			case 'ʦ': case 'ʣ':
				if (_6286 == 'ɿ')
					_6288 = 'ɿ';
				else
					_6288 = _2167._5732(_6286);
				break;
			case _2167._3825:
				_6288 = _2167._5412;
				break;
			case 'ʧ': case 'ʤ':
				_6288 = _2167._5414;
				break;
			case _2167._3885:
				if (_6286 == 'ʅ')
					_6288 = 'ʅ';
				else
					_6288 = _2167._5726(_6286);
				break;
			case _2167._3866: case _2167._3867:
				if (_6286 == 'ʅ')
					_6288 = 'ʅ';
				else
					_6288 = _2167._5738(_6286);
				break;
			case _2167._3702:
				_6288 = _2167._5408;
				break;
			case _2167._3703:
				_6288 = _2167._5409;
				break;
			case 'ʨ': case 'ʥ':
				_6288 = _2167._5397;
				break;
			case _2167._3704: case _2167._3705:
				_6288 = _2167._5398;
				break;
			case _2167._3818:
				_6288 = _2167._5401;
				break;
			case _2167._3819: case _2167._3865:
				_6288 = _2167._5403;
				break;
		}
		let _6289;
		_6289 = _6114._6214(_6152, _6288);
		_6289._2294 = _6286;
		_6289._3592 = "清辅音后的浊辅音";
		if (_6285 == _2167._3818)
			_6289._3587 *= 0.9;
		else
			_6289._3587 *= 0.3333;
		_3634._3636(_6289);
		return true;
	}

	
	
	
	static _6158(_6152, _6285, _6286)
	{
		
		if (_6285 != 'ɸ' && _6285 != 'ç' && (!_2167._5524(_6285)) && (!_2167._5534(_6285)) && _6285 != 'ɕ' && _6285 != _2167._3706)
			return;
		let _5536, _5532, _3642;
		
		
		
		
		
		
		
		if (_6285 == 'ɸ')
		{
			_5536 = 'ɸ';
			_5532 = 'β';
			_3642 = 'ɯ';
		}
		else if (_6285 == 'ç')
		{
			_5536 = 'ç';
			_5532 = 'ʝ';
			_3642 = 'i';
		}
		else if (_2167._5534(_6285))
		{
			let _6290;
			_6290 = _6285;
			_5536 = _6290;
			_5532 = _2167._5535(_6290);
			_3642 = _2167._5539(_6290);
			if (_2167._5450(_6286))
			{
				_5532 = _2167._5537(_5532);
				_5536 = _2167._5531(_5532);
			}
		}
		else if (_6285 == 'ɕ')
		{
			_5536 = 'ɕ';
			_3642 = null;
			_5532 = 'ʑ';
		}
		else if (_6285 == _2167._3706)
		{
			_5536 = _2167._3706;
			_3642 = null;
			_5532 = _2167._3707;
		}
		else if (_2167._5524(_6285))
		{
			_5536 = _2167._5525(_6286, _6285);
			_3642 = _6286;
			_5532 = null;
		}
		
		
		if (_3642)
			if (_3642 == _6286)
				return;
		let _6291;
		_6291 = _5532;
		if (!_6291)
			_6291 = _3642;
		let _6289;
		_6289 = _6114._6214(_6152, _6291);
		_6289._3592 = "清辅音后的浊辅音";
		_6289._3587 /= 3;
	}

	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	static _6167(_6152, _3779, _3780)
	{
		if ((!_3779) || (!_3780) || (_6152.length == 0))
			return;
		let _5875;
		_5875 = _3779[_3779.length - 1];
		if (!(_5875 == 'p' || _5875 == _2167._3821 || _5875 == 'f' || _5875 == 'ɸ' || _5875 == 'ç' || _5875 == 't' || _5875 == _2167._3822 || _2167._5524(_5875) || _5875 == 'k' || _5875 == _2167._3823 || _2167._5534(_5875) || _2167._5546(_5875) || _5875 == _2167._3824 || _5875 == _2167._3825 || _5875 == _2167._3885 || _5875 == _2167._3702 || _5875 == _2167._3703 || _5875 == _2167._3706 || _5875 == _2167._3707 || _5875 == _2167._3704 || _5875 == _2167._3705))
			return;
		let _6292;
		if (_2167._5546(_5875) && (_5875 != _2167._3818 && _5875 != _2167._3819 && _5875 != _2167._3865 && _5875 != 'ʨ' && _5875 != _2167._3704 && _5875 != 'ʥ' && _5875 != _2167._3705))
			_6292 = _2167._5548(_5875);
		else if (_2167._5417(_5875) && (!(_5875 == _2167._3824 || _5875 == _2167._3825 || _5875 == _2167._3885 || _5875 == _2167._3702 || _5875 == _2167._3703)))
		{
			_6292 = _2167._5418(_5875);
			_6292 = _2167._5441(_6292);
		}
		else
			_6292 = _5875;
		let _5569;
		_5569 = _3780[0];
		if (_2167._5877(_5875, _5569))
		{
			_6292 = _2167._5878(_5875, _5569);
			if (_2167._3620(_6292))
				_6292 = _2167._5535(_6292);
		}
		let _6293;
		let _6278;
		for (_6293 = _6152.length - 1; _6293 >= 0; _6293--)
		{
			_6278 = _6152[_6293];
			if (_6278._2291 == _6292)
				break;
		}
		if (_6293 == -1)
		{
			console.assert(0);
			return;
		}
		
		if (!_6278._3609())
			console.assert(0);

		if (_5875 == _2167._3824  || _5875 == _2167._3885 ||  _5875 == _2167._3818)
			_6278._3604._6294();
		else if (_5875 == _2167._3825 || _5875 == _2167._3702 || _5875 == _2167._3703)
			_6278._3604._6295();
		else if (_5875 == 'ʧ' || _5875 == 'ʤ' )
			_6278._3604._6296();
		else if (_5875 == 'ʨ' || _5875 == 'ʥ')
			_6278._3604._6297();
		else if (_5875 == 'ʦ' || _5875 == _2167._3866 || _5875 == 'ʨ' || _5875 == _2167._3704 || _5875 == 'ʣ' || _5875 == _2167._3867 || _5875 == 'ʥ' || _5875 == _2167._3705 || _5875 == _2167._3819 || _5875 == _2167._3865)
			_6278._3604._6298();
		else if (_2167._5428(_5875) )
		{
			if (_5875 == _2167._3821)
			{
				if (_5569 == 'a' || _5569 == 'ä' || _5569 == 'ɑ' || _5569 == 'ʌ' || _5569 == 'ɤ' || _5569 == 'ə' || _5569 == 'ɜ' || _5569 == 'ɐ'|| _5569 == 'ɒ')
					_6278._3604._6299();
				else if (_5569 == 'o' || _5569 == _2167._3649 || _5569 == 'ɵ')
					_6278._3604._6300();
				else if (_5569 == 'ɔ' || _5569 == 'ɛ' || _5569 == _2167._3861 || _5569 == 'æ')
					_6278._3604._6301();
				else if (_5569 == 'ɨ')
					_6278._3604._6302(); 
				else if (_5569 == 'u' || _5569 == 'ʊ' || _5569 == 'ʋ')
					_6278._3604._6303();
				else
					_6278._3604._6302();
			}
			else
			{
				if (_2167._5440(_5875))
				{
					if (_5875 == _2167._3823 && _2167._5450(_5569))
						_6278._3604._6304();
					else if (_5875 == _2167._3823)
						_6278._3604._6305();
					else if (_5875 == _2167._3822)
						_6278._3604._6306();
					else
						console.assert(0);
				}
				else
				{
					switch (_5875)
					{
						case 'p': _6278._3604._6307(); break;
						case 't': _6278._3604._6308(); break;
						case 'k': _6278._3604._6309(); break;
						default: console.assert(0); break;
					}
				}
			}
		}
		else if (_5875 == 'f' || _5875 == 'h' || _5875 == 'x')
			_6278._3604._6310();
		else if (_2167._5431(_5875) || _5875 == _2167._3706)
			_6278._3604._6311();
		else
			console.assert(0)
		
		
		let _6312;
		_6312 = 0;
		let _6313;
		for (_6313 = _6293; _6313 < _6152.length; _6313++)
		{
			let _6314 = _6152[_6313];
			if (_2167._5870(_6314._2291))
				break;
			_6312 += _6314._3587;
		}
		_6313--;
		let _6315;
		_6315 = _6313 + 1;
		if (_6313 >= _6152.length - 1)
			_6313 = _6152.length - 1;
		let _6316;
		
		if (_5875 == 'p' || _5875 == 't' || _5875 == 'k')
			_6316 = this._6317(_5875, _5569, _6152[_6315]._3587);
		else if (_5875 == 'f')
			_6316 = 30;
		else if (_5875 == 'h' || _5875 == 'x')
			_6316 = 50;
		else if (_5875 == 'ʦ' || _5875 == 'ʧ' || _5875 == _2167._3866 || _5875 == 'ʨ' || _5875 == _2167._3704 || _5875 == 'ʣ' || _5875 == 'ʤ' || _5875 == _2167._3867 || _5875 == 'ʥ' || _5875 == _2167._3705 || _5875 == _2167._3819 || _5875 == _2167._3865)
			_6316 = 45;
		else
		{
			let _6318;
			_6318 = _3513._6144;
			_6316 = _6318 * 0.125;
			let _6319;
			if (_2167._5440(_5875))
				_6319 = _6312 * 0.25;
			else
				_6319 = _6312 * 2;
			if (_6316 > _6319)
				_6316 = _6319;
		}
		_6278._3597 = _6312 + _6316;
		

		if (_6293 + 1 < _6152.length)
		{
			let _6320;
			_6320 = _6152[_6293 + 1];
			_6320._2293 = _6278._2294;
		}

	}
	static _6317(_3688, _3642, _6318)
	{
		if ((_3688 == 'p' || _3688 == 'b') && _3642 != 'i')
			return _6318 * 0.2;
		else if ((_3688 == 't' || _3688 == 'd') || (_3688 == 'k' || _3688 == 'g') || ((_3688 == 'p' || _3688 == 'b') && _3642 == 'i'))
			return _6318 * 0.25;
		else
		{
			console.assert(0);
			return _6318 * 0.25;
		}
	}
	static _6168(_6152, _3779, _3780)
	{
		if (_3779 != 'b' && _3779 != 'd' && _3779 != 'g')
			return;
		let _6321;
		let _6322;
		_6322 = false;
		for (let _1051 = 0; _1051 < _6152.length; _1051++)
		{
			_6321 = _6152[_1051];
			switch (_3779)
			{
				case 'b':
					if (_2167._3621(_6321._2291))
						_6322 = true;
					break;
				case 'd':
					if (_2167._3622(_6321._2291))
						_6322 = true;
					break;
				case 'g':
					if (_2167._3623(_6321._2291))
						_6322 = true;
					break;
			}
			if (_6322)
				break;
		}
		if (!_6322)
			return;
		switch (_3779)
		{
			case 'b': _6321._2293 = _2167._5801(_3780[0]); break;
			case 'd': _6321._2293 = _2167._5826(_3780[0]); break;
			case 'g': _6321._2293 = _2167._5839(_3780[0]); break;
		}
		_6321._3597 = this._6317(_3779, _3780[0], _6321._3587);
		switch (_3779)
		{
			case 'b': _6321._3604._6307(); break;
			case 'd': _6321._3604._6308(); break;
			case 'g': _6321._3604._6309(); break;
			default: console.assert(0); break;
		}
	}

	
	
	
	
	
	
	
	
	
	
	
	
	
	static _6160(_6152, _3779, _3780)
	{
		if ((!_3779) || (!_3780) || (_6152.length == 0))
			return;
		let _5875;
		_5875 = _3779[_3779.length - 1];
		if (_5875 != _2167._3821 && _5875 != 'p' && _5875 != _2167._3822 && _5875 != 't' && _5875 != _2167._3823 && _5875 != 'k' && _5875 != 'b' && _5875 != 'f' && _5875 != 'd' && _5875 != 'g' && _5875 != 'h' && _5875 != 'x')
			return;
		let _5569;
		_5569 = _3780[0];
		let _6323, _6324, _6325;
		[_6323, _6324, _6325] = _2167._5879(_5875, _5569);
		if (_6323 == null)
			return;
		let _6270;
		_6270 = _6114._6214(_6152, _6323);
		_6270._2294 = _5569;
		if (_5875 == _2167._3821)
		{
			_6270._3587 *= 0.28;
			_3634._3636(_6270);
		}
		else
		{
			if (_5875 == 'f')
			{
				if (_6324)
					_6270._3587 = 125;
				else
					_6270._3587 = 90;
			}
			else if ((_5875 == 'k' || _5875 == 'g') && (_5569 == 'y' || _5569 == 'œ'))
			{
				_6270._3587 = 320;
			}
			else
			{
				_6270._3587 = 97;
			}
			_3634._3637(_6270);
		}

		if (_6324)
		{
			_6270._2294 = _6324;
			_6270._3594 = true;
			let _6326;
			_6326 = _6114._6214(_6152, _6324);
			_6326._2294 = _5569;
			_6326._3587 = 159;
			_6326._3593 = true;
			_3634._3638(_6326);

			if (_6325)
			{
				_6326._3594 = true;
				_6326._2294 = _6325;
				_3634._3636(_6326);
				let _6327;
				_6327 = _6114._6214(_6152, _6325);
				_6327._2294 = _5569;
				_6327._3587 = 159;
				_6327._3593 = true;
				_3634._3636(_6270);
				_3634._3638(_6327);
			}
		}
    }


	

	
	
	
	static _6162(_6152, _3779, _3780)
	{
		if ((!_3779) || (!_3780) || (_6152.length == 0))
			return;
		let _5875;
		_5875 = _2167._5878(_3779[_3779.length - 1], _3780[0]);
		if ((!_2167._3619(_5875)) && (!_2167._5417(_5875)) && (!_2167._3621(_5875)) && (!_2167._3622(_5875)) && (!_2167._3623(_5875)) && (!_2167._5530(_5875)))
			return;
		if (_2167._3620(_3779))
			return;
		let _6321;
		let _6328;
		for (_6328 = 0; _6328 < _6152.length; _6328++)
		{
			let _362;
			_362 = _6152[_6328];
			if (_362._2291 == _5875)
			{
				_6321 = _362;
				break;
			}
		}
		if (!_6321)
			return;
		if (!_6321._3610())
			console.assert(0);
		_6321._3597 = 130;
		let _422;
		_422 = _6321._3604;
		_422._6329();
	}
	
	
	
	
	static _6161(_6152, _3779, _3780)
	{
		if ((!_3779) || (!_3780) || (_6152.length == 0))
			return;
		let _5875;
		_5875 = _2167._5878(_3779[_3779.length - 1], _3780[0]);
		if (!_2167._3619(_5875))
			return;
		if (!_2167._3620(_3779))
			return;
		let _6321;
		let _6328;
		for (_6328 = 0; _6328 < _6152.length; _6328++)
		{
			let _362;
			_362 = _6152[_6328];
			if (_362._2291 == _5875)
			{
				_6321 = _362;
				break;
			}
		}
		if (!_6321)
			return;
		if (!_6321._3609())
			console.assert(0);
		_6321._3597 = _6321._3587 + 80;
		let _422;
		_422 = _6321._3604;
		switch (_3779)
		{
			case 'ð': _422._6330(); break;
			case 'z': _422._6331(); break;
			case 'ʒ': _422._6332(); break;
			case 'ʐ': _422._6333(); break;
		}
			
	}

	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	
	static _6163(_2282, _3779, _6334)
	{
		let _6335;
		let _6336;
		let _6337;
		if (_2282.length == 0)
		{
			
			_6335 = false;
			_6336 = true;
			_6337 = null;
		}
		else
		{
			_6337 = _2282[_2282.length - 1];
			let _6338;
			_6338 = _3779[_3779.length - 1];
			if (_6337._2294 == _6334)
			{
				
				
				
				if (_6337._2291 == _6337._2294)
				{
					_6335 = false;
					_6336 = false;					
				}
				
				
				else
				{
					_6335 = false;
					_6336 = true;
				}
			}
			
			
			else if (_6338 == 'p' || _6338 == _2167._3821 || _6338 == 'b')
			{
				_6335 = true;
				
					_6336 = true;
			}
			else if (_6338 == 't' || _6338 == _2167._3822 || _6338 == 'd')
			{
				_6335 = true;
				
					_6336 = true;
			}
			
			else if (_6338 == 'k' || _6338 == _2167._3823 || _6338 == 'g')
			{
				_6335 = true;
				_6336 = true;
			}
			
			
			
			else if (_6338 == _2167._3824 || _6338 == _2167._3825 || _6338 == _2167._3885 || _6338 == _2167._3702 || _6338 == _2167._3703)
			{
				_6335 = false;
				_6336 = true;
			}
			
			
			
			else if (_6338 == 'ʨ'|| _6338 == this._3704 || _6338 == 'ʥ'  || _6338 == this._3705)
			{
				_6335 = false;
				_6336 = true;
			}
			
			
			else if (_2167._5417(_6338))
			{
				let _6339;
				if (_2167._5417(_6338))
				{
					_6339 = _2167._5550(_6338);
					_6339 = _2167._5539(_6339);
				}
				_6335 = true;
				if (_6334 != _6339)
					_6336 = true;
			}
			else if (_6338 == 'ɕ' || _6338 == _2167._3706)
			{
				_6335 = true;
				_6336 = true;
			}
			else if (_6338 == 'f')
			{
				if (_6334 != 'u' && _6334 != 'ʋ' && _6334 != 'v')
					if (_6334 != 'i')
						console.assert(0);
				_6335 = false;
				_6336 = true;
			}
			else if (_6338 == 'ɸ' || _6338 == 'ç' || _2167._5524(_6338) || _2167._5534(_6338))
			{
				let _6340;
				_6340 = _2282[_2282.length - 1]._2291;
				function _6341()
				{
					if (_6340 == 'ɸ' || _6340 == 'ç')
						return true;
					if (_2167._5524(_6340))
						return true;
					if (_2167._5534(_6340))
						return true;
					if (_6340 == _2167._3872 || _6340 == _2167._3874)
						return true;
					return false;
				}
				if (!_6341())
				{
					if (!(_2282.length >= 2))
						console.assert(0);
					_6340 = _2282[_2282.length - 2]._2291;
					if (!_6341())
						console.assert(0);
				}
				function _6342()
				{
					if (_6338 == 'ɸ' && _6334 == 'ɯ')
						return true;
					if (_6338 == 'ç' && _6334 == 'i')
						return true;
					if (_2167._5524(_6340) && _2167._5527(_6340) == _6334)
						return true;
					if (_2167._5534(_6338) && _2167._5539(_6338) == _6334)
						return true;
					return false;
				}
				if (_6342())
					_6335 = false;
				else
					_6335 = true;
				_6336 = true;
			}
			else if (_6338 == 'ɾ' || _6338 == 'ɺ')
			{
				_6335 = true;
				_6336 = true;
            }
		}
		if (_6335)
			_6337._2294 = _6334;
		if (_6336)
		{
			if (_6337)
			{
				if (_6337._3615())
					_6337._3594 = true;
			}
			let _6343;
			_6343 = _6114._6214(_2282, _6334);
			if (_6337)
				if (_6337._3594)
					_6343._3593 = true;
		}
	}

	
	static _6166(_2282, _6344)
	{
		let _6345;
		_6345 = null;
		if (_2282.length)
		{
			let _6346 = _2282[_2282.length - 1];
			_6345 = _6346._2294;
			let _6347;
			_6347 = _2167._5852(_6345)._3859;
			if (!_2167._3616(_6347))
				_6345 = null;
			if (_6345)
			{
				if (_6346._2291 == _6346._2294)
				{
					if (_6345 != _6344)
						_6346._2294 = _6344;
					return;
				}
				_6346._3594 = true;
			}
		}

		let _362;
		_362 = _6114._6214(_2282, _6344);
		if (_6345)
		{
			_362._2291 = _6345;
			_362._3593 = true;
		}
	}
	
	static _6273(_2282, _6288)
	{
		for (let _2290 = 0; _2290 < _6288.length; _2290++)
			_5574._6166(_2282, _6288[_2290]);
	}
	
	static _6169(_2282, _3688, _416)
	{
		for (let _2290 = 0; _2290 < _3688.length; _2290++)
		{
			let _388;
			_388 = _3688[_2290];
			if (!_5574._5575(_2282, _388, _416))
			{
				if (_388 == 'ɫ')
					_5574._6273(_2282, 'ɫ');
				else
					_6114._6214(_2282, _388, _416);
			}
		}
	}
}


// ---- _360/_419.js ----
﻿class _6174
{
	
	static _6348(_2282, _2286, _5875, _6192, _6193)
	{
		let _6349 = null;
		let _6350 = null;
		
		function _6351(_5875)
		{
			let _6352, _6353;
			switch (_5875)
			{
				case 'f': _6352 = _2167._4484; _6353 = _2167._4484; break;
				case 'θ': _6352 = 'θ'; _6353 = 'θ'; break;
				case 's': _6352 = 's'; _6353 = 's'; break;
				case 'ʃ': _6352 = 'ʃ'; _6353 = 'ʃ'; break;
				case _2167._3821: _6352 = _2167._4099; _6353 = _2167._4127; break;
				case _2167._3822: _6352 = _2167._4157; _6353 = _2167._4184; break;
				case _2167._3823: _6352 = _2167._4248; _6353 = _2167._4275; break;
			}
			let _362;
			_362 = _6114._6214(_2282, _6352);
			_362._2294 = _6353;
			switch (_362._3592)
			{
				case "爆破清音": _362._3592 = "_9852"; break;
				case "清摩擦音": _362._3592 = "_9853"; break;
			}
			if (_5875 == 'θ' || _5875 == 's' || _5875 == 'ʃ' || _5875 == 'f')
			{
				_362._3604._6354();
				_362._3587 = 330;
			}
			else if (_5875 == _2167._3822 || _5875 == _2167._3823)
			{
				_362._3604._6355();
				_362._3587 = 180;
			}
			else if (_5875 == _2167._3821)
			{
				_362._3604._6299();
				_362._3604._6080(0.35);
				_362._3587 = 180;
			}
			return _362;
		}
		if (_5875 == 'θ' || _5875 == 's' || _5875 == 'ʃ' || _5875 == 'f' || _5875 == _2167._3821 || _5875 == _2167._3822 || _5875 == _2167._3823 )
		{
			
			_6351(_5875);
		}
		else if (_5875 == _2167._3824 || _5875 == _2167._3825 || _5875 == _2167._3818 || _5875 == _2167._3885 || _5875 == _2167._3702)
		{
			
			let _6352, _6353;
			switch (_5875)
			{
				case _2167._3824: _6352 = _2167._5159; _6353 = _2167._5130; break;
				case _2167._3825: _6352 = _2167._5411; _6353 = _2167._5410; break;
				case _2167._3818: _6352 = _2167._5399; _6353 = _2167._5400; break;
				case _2167._3885: _6352 = _2167._5245; _6353 = _2167._5217; break;
				case _2167._3702: _6352 = _2167._5404; _6353 = _2167._5406; break;
			}
			let _362;
			_362 = _6114._6214(_2282, _6352);
			_362._2294 = _6353;
			_362._3592 = "_9854";
			_362._3604._6355();
		}
		else if (_5875 == _2167._3821 + 's' || _5875 == _2167._3823 + 's' || _5875 == 'fs' || _5875 == 'θs' )
		{
			
			
			
			
			
			
			_6351(_5875[0]);
			_6351('s');
		}
		
		else if (_5875 == 'z' || _5875 == 'v' || _5875 == 'vz')
		{
			
			
			
			
			
			if (!_6192)
				console.assert(0);
			let _6356;
			_6356 = _6192._2294;
			if (!_2167._5870(_6356))
				console.assert(0);

			let _6288, _6287;
			switch (_5875)
			{
				case 'z':
					_6288 = 'z';
					_6287 = 's';
					break;
				case 'v':
				case 'vz':
					_6288 = 'ʋ';
					_6287 = _2167._3870;
					break;
			}

			let _6357;
			_6192._3594 = true;
			_6357 = _6114._6214(_2282, _6356);
			_6357._3592 = "_9840";
			_6357._2293 = _6287;
			_6357._3593 = true;
			_6357._2294 = _6288;
			_6357._3587 = 80;
			_6357._3594 = true;
			_6357._3604._6358();
			_6349 = _6357;

			let _5532;
			_5532 = _6114._6214(_2282, _6288);
			_5532._3592 = "_9841";
			_5532._2293 = _6287;
			_5532._3593 = true;
			_5532._3587 = 160;
			_5532._3597 = _6357._3587 + _5532._3587 * 0.4;
			_5532._3604._6359();

			
			
			
			
			
			if (_5875 == 'vz')
			{
				_6357._3592 = "_9842";

				_5532._3592 = "_9843";
				_5532._3594 = true;
				_5532._3587 = 80;
				_5532._3597 = _6357._3587 + _5532._3587 * 0.4;

				let _6360;
				_6360 = _6114._6214(_2282, 'z');
				_6360._3592 = "_9844";
				_6360._2291 = _5532._2294;
				_6360._2293 = 's';
				_6360._3593 = true;
				_6360._3587 = 160;
				_6360._3597 = _6360._3587 * 0.8;
				_6360._3604._6359();
				_3634._3665(_6360);
			}
			_6350 = _5532;
		}
		else if (_5875 == 't' || _5875 == 'k' || _5875 == 'kz')
		{
			
			
			let _6361, _6362;
			switch (_5875)
			{
				case 't':
					_6361 = 't';
					_6362 = 'ə';
					break;
				case 'k': case 'kz':
					_6361 = 'k';
					_6362 = 'ə';
					break;
			}
			_3513._6139(_2282, _6361, _6362, "");
			if (_2282.length != 3)
				console.assert(0);
			_2282.pop();

			let _6363;
			_6363 = _2282[0];
			_6363._3592 = "_9757";
			_6363._3587 = 20;
			_6363._3597 = _6363._3587 * 1.2;
			_6363._3604._6080(0.6);
			let _5442;
			_5442 = _2282[1];
			_5442._3592 = "_9845";
			_5442._3587 = 80;
			_5442._3604._6364();
			
			_6349 = _5442;
			_6350 = _5442;

			
			
			if (_5875 == 'kz')
			{
				_5442._3592 = "_9847";
				_5442._3594 = true;
				_5442._3587 = 27;
				let _5532;
				_5532 = _6114._6214(_2282, _5875[1]);
				_5532._3592 = "_9849";
				_5532._2291 = _5442._2294;
				_5532._3587 = 50;
				_5532._3597 = _5532._3587*0.76;
				_5532._3593 = true;
				_5532._3604._6359();
				_5532._3604._6080(0.7);
				_3634._3665(_5532);
				_6350 = _5532;
			}
		}
		else if (_5875 == 'p' || _5875 == 'pz' )
		{
			
			
			_3513._6139(_2282, "p", "ə", "")
			if (_2282.length != 4)
				console.assert(0);
			_2282.pop();

			let _6363;
			_6363 = _2282[0];
			_6363._3592 = "_9758";
			_6363._3587 = 20;
			_6363._3597 = _6363._3587 * 1.2;
			_6363._3604._6080(0.6);
			let _5442;
			_5442 = _2282[1];
			_5442._3592 = "_9846";
			_5442._3587 = 50;
			_5442._3604._6364();
			
			_6349 = _5442;
			let _6365;
			_6365 = _2282[2];
			_6365._3592 = "_9855";
			_6365 = _2282[2];
			_6365._3592 = "";
			_6365._3587 = 50;
			_6350 = _6365;

			
			
			if (_5875 == 'pz')
			{
				_5442._3592 = "_9848";
				_5442._3587 *= 0.7;
				_6365._3592 = "_9856";
				_6365._3594 = true;
				_6365._3587 *= 0.7;
				let _5532;
				_5532 = _6114._6214(_2282, _5875[1]);
				_5532._3592 = "_9849";
				_5532._2291 = _6365._2294;
				_5532._3587 = 50*1.4;
				_5532._3597 = _5532._3587*0.76;
				_5532._3593 = true;
				_5532._3604._6359();
				_5532._3604._6080(0.7);
				_3634._3665(_5532);
				_6350 = _5532;
			}
		}
		else if (_5875 == "ʦ")
		{
			
			
			

			_3513._6139(_2282, 'ʦ', 'ɹ', "")
			if (_2282.length != 3)
				console.assert(0);
			_2282.pop();

			let _5433;
			_5433 = _2282[0];
			_5433._3592 = "_9857";
			_5433._3587 = 20;
			_5433._3597 = _5433._3587 * 1.2;
			

			let _6366;
			_6366 = _2282[1];
			_6366._3592 = "_9850";
			_6366._3587 = 90;
			_6366._3604._6364();
			_6366._3604._6080(1.7);
			_6349 = _6366;

			_6350 = _6366;
		}
		else if (_5875 == "ʧ")
		{
			
			
			
			
			_3513._6139(_2282, 'ʧ', 'ə', "")
			let _5433;
			_5433 = _2282[0];
			_5433._3592 = "_9857";
			_5433._3587 = 20;
			_5433._3597 = _5433._3587 * 1.2;
			_5433._3604._6080(0.7);

			let _6366;
			_6366 = _2282[1];
			_6366._3592 = "_9851";
			_6366._3587 = 50;
			_6366._3594 = true;
			_6366._3604._6364();
			
			_6349 = _6366;

			let _6367;
			_6367 = _2282[2];
			_6367._3592 = "_6435";
			_6367._3587 = 50;
			_6367._3593 = true;

			_6350 = _6367;
		}
		
		if (_6350 && _2167._5870(_6193))
		{
			
			
			_6349._3592 = _6114._6219(_6349._3592);
			if (_6350 != _6349)
				_6350._3592 = _6114._6219(_6350._3592);
			_6350._3594 = true;

			_2286._2288 = true;
			_2286._2291 = _6350._2294;
			_2286._2294 = _6193;
			_2286._3592 = "_9756";
			_2286._3587 = 50;
			_2286._3598 = _2286._3587 / 2;
			_2286._3593 = true;
			_2286._3594 = true;
			_2286._3604._6368();
		}
	}
	static _6175(_2282, _2286, _6274, _6192, _6193)
	{
		for (let _2290 = 0; _2290 < _6274.length; _2290++)
		{
			let _388;
			_388 = _6274[_2290];
			if (_2290 + 1 < _6274.length)
			{
				let _3683;
				_3683 = _6274[_2290 + 1];
				if (_388 == 'p' || _388 == 'k' || _388 == 'v' || _388 == _2167._3821 || _388 == _2167._3823 || _388 == 'f' || _388 == 'θ')
				{
					if (_3683 == 's' || _3683 == 'z')
					{
						let _6369;
						_6369 = _2290 == 0 ? _6192 : null;
						_2290++;
						let _6370;
						_6370 = _2290 == _6274.length - 1 ? _6193 : null;
						_6174._6348(_2282, _2286, _388 + _6274[_2290], _6369, _6370);
						continue
					}
				}
			}
			let _6370;
			_6370 = _2290 == _6274.length - 1 ? _6193 : null;
			let _6369;
			_6369 = _2290 == 0 ? _6192 : null;
			_6174._6348(_2282, _2286, _388, _6369, _6370);
		}
	}

	static _6180(_6371, _6179)
	{
		let _6277;
		switch (_6371)
		{
			case 'p': _6277 = 'u'; break;
			case 'k': _6277 = 'ɤ'; break;
			default: console.assert(0); break;
		}

		let _6176 = new Array();
		_3513._6139(_6176, _6371, _6277, "")
		if (_6176.length != 3 && _6176.length != 4)
			console.assert(0);
		
		let _6372;
		_6372 = _6176[0];
		_6372._3592 = "英语bglr清擦音";
		
		let _6373;
		_6373 = _6176[1];
		_6373._3592 = "英语bglr爆破音";
		if (_6176.length >= 4)
		{
			
			let _6374;
			_6374 = _6176[2];
			_6374._3592 = "_6374";
		}
		
		let _6375;
		_6375 = _6176[_6176.length-1];
		_6375._3592 = "英语bglr过度音";
		_6375._2294 = _6179;
		_6375._3587 = 250;
		

		return _6176;
	}
}



// ---- _360/_420.js ----
﻿class _6205
{
	static _6206(_2280,_2512, _2485, _6202)
	{
		let _2279;
		_2279 = _2280;
		let _6376;
		if (_6202 == "_1794")
			_6376 = _2279._3631();
		let _6377;
		if (_6202 == "_1795")
			_6377 = _2279._3632();
		let _6378;
		if (_6202 == "_1795")
			_6378 = _2279._2287;
		return [_6376, _6377, _6378];
	}
	static _6379(_2512, _2485, _6202)
	{
		let _6380, _6381;
		_6381 = null;
		_6380 = null;
		if (_6202 == '_1795')
		{
			_6380 = _2512[_2485];
			if (_2485 + 1 < _2512.length)
				_6381 = _2512[_2485 + 1];
		}
		else
		{
			if (_2485 - 1 >= 0)
				_6380 = null;
			_6380 = _2512[_2485 - 1];
			_6381 = _2512[_2485];
		}
		return [_6380, _6381];
    }
	
	
	
	static _6209(_2280, _2512, _2485, _6202)
	{
		if (!_1230._6194(_2512, _2485, _6202))
			return false;

		let _6376, _6377, _6382;
		[_6376, _6377, _6382] = this._6206(_2280, _2512, _2485, _6202);

		let _6380, _6381;
		[_6380, _6381] = this._6379(_2512, _2485, _6202);
		if ((!_6380) || (!_6381))
			return false;

		
		let _3778, _3779, _3780, _3781, _3782;
		[_3778, _3779, _3780, _3781, _3782] = _6380._2586._3843();
		if ((!_3778) && (!_3780) && _3779.length == 1 && _2167._5434(_3779))
		{
			if (_6382)
			{
				if (_6377)
					_6377._3594 = true;
				_6382._2291 = _6377._2294;
				if (_6376)
					_6382._2294 = _6376._2291;
				else
				{
					let _6383;
					[_6383, _6382._2294] = this._6384(_2512, _2485);
				}
				_6382._2288 = true;
				_6382._3587 = 200;
				_6382._3598 = _6382._3587 / 2;
				_6382._3592 = "过度声带音";
			}
			if (_6376)
				_6376._3593 = true;
			return true;
		}

		
		[_3778, _3779, _3780, _3781, _3782] = _6381._2586._3843();
		if ((!_3778) && (!_3780) && _3779.length == 1 && _2167._5434(_3779))
		{
			if (_6382)
			{
				if (_6377)
					_6377._3594 = true;
				_6382._2288 = false;
				_6382._3592 = "过度声带音";
			}
			if (_6376)
				_6376._3593 = true;
			return true;
		}

		return false;
	}
	
	static _6211(_2280, _2512, _2485, _6202)
	{
		if (!_1230._6194(_2512, _2485, _6202))
			return false;

		let _6376, _6377, _6382;
		[_6376, _6377, _6382] = this._6206(_2280, _2512, _2485, _6202);

		let _6385, _6386;
		if (_6202 == '_1795')
			[_6385, _6386] = this._6384(_2512, _2485);
		else
			[_6385, _6386] = this._6384(_2512, _2485 - 1);
		if (_6385 != _6386)
			return false;
		if (_6377)
			_6377._3594 = true;
		if (_6382)
		{
			_6382._2288 = false;
			_6382._3592 = "过度声带音";
		}
		if (_6376)
			_6376._3593 = true;
		return true;
	}
	
	static _6210(_2280, _2512, _2485, _6202)
	{
		let _6376, _6377, _6382;
		[_6376, _6377, _6382] = this._6206(_2280, _2512, _2485, _6202);

		let _6380, _6381;
		[_6380, _6381]=this._6379(_2512, _2485, _6202);
		if (!_6381)
			return false;

		let _6387;
		_6387 = _6381._2586._6148();
		if (!_2167._5415(_6387))
			return false;

		let _6388;
		_6388 = null;
		if (_6377)
			_6388 = _6377._2294;
		else if (_6380)
			_6388 = _6380._2586._6151();

		
		
		if (_6388 && _2167._5870(_6388) && _1230._6389(_2512, _2485, _6202))
		{
			
			if (_6377)
				_6377._3594 = true;
			if (_6382)
			{
				if (_6382._3592 != "过度到浊辅音前声带音" || (!_6382._2288))
				{
					_6382._2288 = true;
					_6382._3592 = "过度到浊辅音前声带音";
					_6382._3587 = 200;
					_6382._3598 = _6382._3587 / 2;
				}
				_6382._2291 = _6388;
				_6382._2294 = _6387;
				_6382._3593 = true;
				_6382._3594 = true;
			}
			if (_6376)
			{
				_6376._3593 = true;
				if (!_6376._3613())
					_6376._3604._6390();
			}
		}
		else
		{
			
			if (_6377)
				_6377._3594 = false;
			if (_6382)
			{
				_6382._2288 = false;
				_6382._3592 = "过度声带音";
				_6382._3593 = false;
				_6382._3594 = false;
			}
			if (_6376)
			{
				_6376._3593 = false;
				if (_6376._3613())
				{
					_6376._3604._6247();
					_6376._3604._2414(0.2);
				}
			}
		}
		return true;
	}
	
	
	static _6207(_2280, _2512, _2485, _6202)
	{
		let _6376, _6377, _6382;
		[_6376, _6377, _6382] = this._6206(_2280, _2512, _2485, _6202);

		let _6380, _6381;
		[_6380, _6381] = this._6379(_2512, _2485, _6202);

		if (!_6380)
			return false;
		let _6391;
		_6391 = _6380._2586._2280._3632();
		if (!_6114._6131(_6391._3592))
			return false;

		let _6392;
		_6392 = null;
		if (_6381)
			_6392 = _6381._2586._6148();

		if (!(_1230._6194(_2512, _2485, _6202) && _6392 && _2167._5870(_6392)))
		{
			if (_6202 == '_1795')
			{
				let _2279;
				_2279 = _2280;
				let _6130;
				_6130 = _2279._2285;
				for (let _1051 = 0; _1051 < _6130.length; _1051++)
				{
					let _362 = _6130[_1051];
					let _3859;
					_3859 = _362._3592;
					if (_6114._6131(_3859))
					{
						_3859 = _6114._6216(_3859);
						if (_3859)
							_362._3592 = _3859
					}
				}
				_6114._6238(_2279);
			}
			if (_6377)
			{
				_6377._3594 = false;
			}
			if (_6382)
			{
				_6382._2288 = false;
				_6382._3592 = "过度声带音";
				_6382._3593 = false;
				_6382._3594 = false;
			}
			if (_6376)
				_6376._3593 = false;
			return false;
		}

		if (_6202 == '_1795')
		{
			let _2279;
			_2279 = _2280;
			let _6130;
			_6130 = _2279._2285;
			for (let _1051 = 0; _1051 < _6130.length; _1051++)
			{
				let _362 = _6130[_1051];
				let _3859;
				_3859 = _362._3592;
				if (_6114._6131(_3859))
				{
					_3859 = _6114._6219(_3859);
					if (_3859)
						_362._3592 = _3859
				}
			}
			_6114._6115(_2279);
		}
		if (_6377)
		{
			_6377._3594 = true;
		}
		if (_6382)
		{
			if (_6382._3592 != "_9756" || (!_6382._2288))
			{
				_6382._2288 = true;
				_6382._3592 = "_9756";
				_6382._3587 = 50;
				_6382._3598 = _6382._3587 / 2;
				_6382._3604._6368();
			}
			_6382._2291 = _6391._2294;
			_6382._2294 = _6392;
			_6382._3593 = true;
			_6382._3594 = true;
		}
		if (_6376)
			_6376._3593 = true;
		return true;
	}

	static _6384(_2512, _2485)
	{
		if (_2485 < 0 || _2485 >= _2512.length - 1)
			return [null, null];

		let _6393;
		_6393 = _2512[_2485];
		let _6394;
		_6394 = _6393._2586;
		let _6395;
		_6395 = _6394._6151();


		let _6195;
		_6195 = _2512[_2485 + 1];
		let _6196;
		_6196 = _6195._2586;
		let _3683;
		_3683 = _6196._6148();
		if (_2167._5415(_3683))
			_3683 = _2167._5416(_3683);
		return [_6395, _3683];
	}
	static _6396(_2280, _2512, _2485)
	{
		let _2279;
		_2279 = _2280;
		let _6382 = _2279._2287;
		[_6382._2291, _6382._2294] = this._6384(_2512, _2485);
	}
	static _6212(_2280, _2512, _2485, _6202)
	{
		let _6376, _6377, _6382;
		[_6376, _6377, _6382] = this._6206(_2280, _2512, _2485, _6202);

		if (_1230._6397(_2512, _2485, _6202))
		{
			if (_6377)
				_6377._3594 = true;
			if (_6382)
			{
				if (_6382._3592 != "过度声带音" || (!_6382._2288))
				{
					_6382._3587 = 200;
					_6382._3598 = _6382._3587 / 2;
				}
				_6382._3593 = true;
				_6382._3594 = true;
				_6382._3592 = "过度声带音";
				_6382._2288 = true;
				this._6396(_2280, _2512, _2485);
			}
			if (_6376)
				_6376._3593 = true;
			return true;
		}
		else
		{
			if (_6377)
				_6377._3594 = false;
			if (_6382)
			{
				_6382._3592 = "过度声带音";
				_6382._2288 = false;
			}
			if (_6376)
				_6376._3593 = false;
			return false;
		}
	}
}


// ---- _360/_421.js ----
﻿function _6012()
{
    let _6398, _6399;
    _6398 = _412.value;
    _6399 = _412._1952;
    if (_6398 == 0 && _6399 == _5904)
        _413.style.display = "none";
    else
        _413.style.display = "";
}
function _5964(_6398, _6399)
{
    _412._1152(_6398, _6399);
    _6012();
}
function _6400()
{
    return [_412.value, _412._1952];
}
function _5965(_6199)
{
    function _6401(_956)
    {
        let _6402, _6403;
        [_6402, _6403] = _6400();
        return Math.round(_870._1058(0, _5909, _6402, _6403, _956));
    }
    for (let _1051 = 0, _6404 = 0; _1051 < _5893.length; _1051++)
    {
        let _362 = _5893[_1051];
        let _2115 = _362._3587;
        if (_1051 == _6199)
            return [_6401(_6404), _6401(_6404 + _2115) - 1];
        _6404 += _2115;
    }
}
function _5966(_6199)
{
    function _6401(_956)
    {
        let _6402, _6403;
        [_6402, _6403] = _6400();
        return _870._1058(0, _5909, _6402, _6403, _956);
    }
    for (let _1051 = 0, _6404 = 0; _1051 < _5893.length; _1051++)
    {
        let _362 = _5893[_1051];
        let _2115 = _362._3587;
        if (_1051 == _6199)
            return [_6401(_6404), _6401(_6404 + _2115)];
        _6404 += _2115;
    }
}
function _6405(_6406)
{
    let _6402, _6403;
    [_6402, _6403] = _6400();
    let _6407;
    _6407 = _6403 - _6402;
    return _6402 + _6407 * _6406 / _5909;
}
function _6037(_6406)
{
    let _6407;
    {
        let _6402, _6403;
        [_6402, _6403] = _6400();
        _6407 = _6403 - _6402;
    }
    return _6407 * _6406 / _5909;
}
function _5995(_6408)
{
    let _6407;
    {
        let _6402, _6403;
        [_6402, _6403] = _6400();
        _6407 = _6403 - _6402;
    }
    return _5909 * _6408 / _6407;
}

class _6409
{
    _6410 = -1;
    _6411 = -1;

    _6412 = 0;
    _6089 = 0;
    _6090 = 0;
    _6413()
    {
        if (this._6410 != -1)
            return _5893[this._6410];
        if (this._6411 != -1)
            return _5893[this._6411];
        return null;
    }
    _6414(_2084)
    {
        return this._6412 +  _5995(_2084);
    }
    _6415(x)
    {
        return _6037(x - this._6412);
    }
    _2520()
    {
        let _362;
        _362 = this._6413();
        let _2084;
        if (this._6410 != -1)
            _2084 = _362._3597;
        if (this._6411 != -1)
            _2084 = _362._3599;
        return _2084;
    }
    _6091(_2084)
    {
        let _362;
        _362 = this._6413();

        if (this._6410 != -1)
            _362._3597 = _2084;
        if (this._6411 != -1)
            _362._3599 = _2084;
    }
    _6416()
    {
        return this._6414(this._2520());
    }
};

function _6102(_362, _6099)
{
    let _422;
    _422 = _362._3604;
    return _422._6417(_6099);
}
function _6113(_362, _6099,x,y)
{
    let _422;
    _422 = _362._3604;
    _422._6418(_6099, x, y);
}
function _6119(_362, _6099)
{
    let _422;
    _422 = _362._3604;
    return _422._6419(_6099);
}
function _6129(_362, _6099,_1008,_1009)
{
    let _422 = _362._3604;
    _422._6420(_6099, _1008, _1009);
}
class _6421
{
    _2115=0;
    _6422=null;
    _6423=null;

    _6424 = true;

    _6425 = false;
    _6426 = 0;
    _6427 = 0;

    _6428 = false;
    _6429 = false;

    _6430 = false;
    _6431 = false;
}
function _6432(_2282, _6199)
{
    let _362;
    _362 = _2282[_6199];
    let _5871;
    _5871 = new _6421();

    function _6433(_1051)
    {
        if (_1051 < 0 || _1051 >= _2282.length)
            return 0;
        return _2282[_1051]._3587;
    };


    
    
    
    if (_362._3592 == "_9852" || _362._3592 == "_9853" || _362._3592 == "_9854")
    {
        _5871._2115 = _362._3587;
        _5871._6422 = _362._3604;
    }
    
    
    
    
    
    
    

    
    
    
    
    
    else if (_362._3592 == "_9840" || _362._3592 == "过度到附属独立浊辅音_然后过度")
    {
        let _6434;
        _6434 = _362._3587 + _2282[_6199 + 1]._3587;
        _5871._2115 = _6434;
        _5871._6423 = _362._3604;
        _5871._6424 = false;
    }
    
    
    
    
    else if (_362._3592 == "_9842" || _362._3592 == "过度到附属独立浊辅音_后跟两个浊辅音_然后过度")
    {
        let _6434;
        _6434 = _362._3587 + _2282[_6199 + 1]._3587 + _2282[_6199 + 2]._3587;
        _5871._2115 = _6434;
        _5871._6423 = _362._3604;
        _5871._6424 = false;
    }
    
    
    
    
    
    
    
    
    
    
    
    
    else if (_362._3592 == "_9841" || _362._3592 == "_9843" || _362._3592 == "附属独立浊辅音_然后过度" || _362._3592 == "附属独立浊辅音_后跟浊辅音1_然后过度")
    {
        _5871._6428 = true;
        _5871._2115 = _362._3597;
        _5871._6422 = _362._3604;
        _5871._6425 = true;
        _5871._6426 = 0;
        _5871._6427 = _6433(_6199 - 1) + _362._3587;
        if (_362._3592 == "附属独立浊辅音_然后过度" || _362._3592 == "附属独立浊辅音_后跟浊辅音1_然后过度")
            _5871._6427 += _6433(_6199 + 1);
    }
    
    
    else if (_362._3592 == "_9844" || _362._3592 == "附属独立浊辅音_后跟浊辅音2_然后过度")
    {
        _5871._2115 = _362._3597;
        _5871._6422 = _362._3604;
        _5871._6425 = true;
        _5871._6426 = 0;
        _5871._6427 = _362._3587;
        if (_362._3592 == "附属独立浊辅音_后跟浊辅音2_然后过度")
            _5871._6427 += _6433(_6199 + 1);
    }



	
	
	
	
    else if (_362._3592 == "_9757" || _362._3592 == "_9758")
    {
        _5871._2115 = _362._3597;
        _5871._6422 = _362._3604;
        _5871._6425 = true;
        _5871._6426 = _362._3587;
        _5871._6427 = _6433(_6199 + 1);
    }

	
	
    
    
    else if (_362._3592 == "_9845" || _362._3592 == "附属爆破浊辅音_然后过度")
    {
        _5871._2115 = _362._3587;
        _5871._6423 = _362._3604;
    }
	
	
	
	
    else if (_362._3592 == "_9846" || _362._3592 == "附属爆破浊辅音_后跟元音_然后过度")
    {
        _5871._2115 = _362._3587 + _2282[_6199 + 1]._3587;
        _5871._6423 = _362._3604;
    }

	
	
    
    
    else if (_362._3592 == "_9847" || _362._3592 == "附属爆破浊辅音_后跟浊辅音_然后过度")
    {
        let _6434;
        _6434 = _362._3587 + _2282[_6199 + 1]._3587;
        _5871._2115 = _6434;
        _5871._6423 = _362._3604;
    }
    
    
    
    
    else if (_362._3592 == "_9848" || _362._3592 == "附属爆破浊辅音_后跟元音_后跟浊辅音_然后过度")
    {
        let _6434;
        _6434 = _362._3587 + _2282[_6199 + 1]._3587 + _2282[_6199 + 2]._3587;
        _5871._2115 = _6434;
        _5871._6423 = _362._3604;
    }
    
    
    
    
    else if (_362._3592 == "_9856" || _362._3592 == "_9858")
    {
        
    }


    
    
    
    
    else if (_362._3592 == "_9849" || _362._3592 == "附属跟随者浊辅音_然后过度")
    {
        _5871._2115 = _362._3597;
        _5871._6422 = _362._3604;
        _5871._6425 = true;
        _5871._6426 = 0;
        _5871._6427 = _362._3587;
    }





    
    
    
    else if (_362._3592 == "_9857")
    {
        _5871._2115 = _362._3597;
        _5871._6422 = _362._3604;
        _5871._6425 = true;
        _5871._6426 = _362._3587;
        _5871._6427 = _362._3587 + _6433(_6199 + 1) + _6433(_6199 + 2);
    }
    
    
    
    
    else if (_362._3592 == "_9850" || _362._3592 == "附属破擦声带音没有元音_然后过度")
    {
        _5871._2115 = _362._3587;
        _5871._6423 = _362._3604;
    }
    
    
    
    
    else if (_362._3592 == "_9851" || _362._3592 == "附属破擦声带音后跟元音_然后过度")
    {
        let _6435;
        _6435 = _2282[_6199 + 1];
        let _6434;
        _6434 = _362._3587 + _6435._3587;
        _5871._2115 = _6434;
        _5871._6423 = _362._3604;
    }
    
    else if (_362._3592 == "_6435")
    {
        
        return null;
    }
    
    else if (_362._3592 == "_9756")
    {
        
        
        _5871._2115 = _362._3587;
        _5871._6423 = _362._3604;
        _5871._6431 = true;
        _5871._6424 = false;
    }
    

    
    else if (_362._3612())
    {
        
        
        
        _5871._2115 = _362._3599;
        _5871._6423 = _362._3604;
        _5871._6425 = true;
        _5871._6426 = _362._3587;
        _5871._6427 = _362._3587 + _6433(_6199 + 1);
        for (let _6436 = _6199 + 2; _6436 < _2282.length; _6436++)
        {
            let _6437 = _2282[_6436];
            if (_6437._3617())
                break;
            _5871._6427 += _6437._3587;
        }
    }
    else if (_362._3592 == "过度到浊辅音前声带音")
    {
        
        
        
        _5871._2115 = _362._3587;
        _5871._6423 = _2282[_6199 + 1]._3604;
        _5871._6429 = true;
        _5871._6430 = true;
        _5871._6424 = false;
    }
    else if (_362._3611())
    {
        
        
        
        let _2591;
        _2591 = _362._3599;
        _5871._2115 = _2591;
        _5871._6423 = _362._3604;
        _5871._6431 = true;
        _5871._6424 = false;
        _5871._6425 = true;
        _5871._6426 = _362._3587;
        _5871._6427 = _362._3587;
        if (_6199 + 1 < _2282.length)
        {
            _5871._6427 += _6433(_6199 + 1);
            for (let _6436 = _6199 + 2; _6436 < _2282.length; _6436++)
            {
                let _6437 = _2282[_6436];
                if (_6437._3617())
                    break;
                _5871._6427 += _6437._3587;
            }
        }
    }
    

    
    
    
    else if (_362._3609() || _362._3610())
    {
        _5871._2115 = _362._3597;
        _5871._6422 = _362._3604;
        if (_362._3609())
        {
            _5871._6425 = true;
            _5871._6426 = _362._3587;
            _5871._6427 = _362._3587;
            for (let _6436 = _6199 + 1; _6436 < _2282.length; _6436++)
            {
                let _6437 = _2282[_6436];
                if (_6437._3617())
                    break;
                _5871._6427 += _6437._3587;
            }
        }
        else if (_362._3610())
        {
            _5871._6425 = true;
            _5871._6426 = 0;
            _5871._6427 = _362._3587;
        }
    }
    else 
        return null;
    
    return _5871;
}
function _6438(_2282, _6199, _6099)
{
    return _6439(_2282, _6199, _6099)._2115;
}

function _5981(_415)
{
    let _6440;
    _6440 = _415._2127;
    {
        let _6441, _6442;
        _6441 = _870._1788(_6440, 1);
        _6442 = _870._1654(_6440, _6440.length - 1);
        let _6443, _6444;
        {
            let _6445;
            for (_6445 = 1; true; _6445++)
            {
                let _1051 = _6440.length - _6445;
                if (_1051 < 0)
                    break;
                let _3688;
                _3688 = _6440[_1051];
                if (!(_2167._5428(_3688) || _2167._5431(_3688) || _2167._5432(_3688)))
                    break;
            }
            _6445--;
            _6444 = _870._1654(_6440, _6440.length - _6445);
            _6443 = _870._1788(_6440, _6445);
        }



        if (_415._3856 && _415._3849)
        {
            if (_415._3851)
            {
                _400.innerText = "";
                _401.innerText = _6443;
                _402.innerText = "";
                _403.innerText = "";
                _6440 = _6444;
            }
            else if (_415._3850)
            {
                _400.innerText = "";
                _401.innerText = "";
                _402.innerText = "";
                _403.innerText = _6441;
                _6440 = _6442;
            }
            else
            {
                if (_415._3852)
                {
                    _400.innerText = _6443;
                    _401.innerText = "";
                    _402.innerText = "";
                    _403.innerText = "";
                    _6440 = _6444;
                }
                else
                {
                    _400.innerText = "";
                    _401.innerText = "";
                    _402.innerText = _6441;
                    _403.innerText = "";
                    _6440 = _6442;
                }
            }
        }
        else if (_415._3856)
        {
            _402.innerText = "";
            _403.innerText = "";
            if (_415._3851)
            {
                _401.innerText = _6443;
                _400.innerText = "";
            }
            else
            {
                _400.innerText = _6443;
                _401.innerText = "";
            }
            _6440 = _6444;
        }
        else if (_415._3849)
        {
            _400.innerText = "";
            _401.innerText = "";
            if (_415._3850)
            {
                _402.innerText = "";
                _403.innerText = _6441;
            }
            else
            {
                _402.innerText = _6441;
                _403.innerText = "";
            }
            _6440 = _6442;
        }
        else
        {
            _400.innerText = "";
            _401.innerText = "";
            _403.innerText = "";
            _402.innerText = "";
        }
    }

    if (_415._3853)
    {
        let _6446;
        _6446 = _2167._2168(_415._3855);
        switch (_6446)
        {
            case "ʦʰ": _6446 = "ʦ"; break;
            case "ʦ": _6446 = "ʣ"; break;
            case "ʧʰ": _6446 = "ʧ"; break;
            case "ʧ": _6446 = "ʤ"; break;
        }
        if (_415._3854)
        {
            _396.innerText = _6446;
            _395.innerText = "";
        }
        else
        {
            _395.innerText = _6446;
            _396.innerText = ""; 
        }
    }
    else
    {
        _396.innerText = "";
        _395.innerText = "";
    }


    if (_415._3857)
    {
        let _6443,_6447;
        {
            let _3778, _6448;
            [_3778, _6448, _6448, _6448, _6448] = _415._3843(false);
            let _6449;
            for (_6449 = 0; _6449 < _6440.length; _6449++)
            {
                let _6450;
                _6450 = _870._1654(_6440, _6449);
                _6450 = _2167._5427(_6450);
                if (_6450 == _3778)
                    break;
            }
            if (_6449 >= _6440.length)
            {
                _6443 = "";
                _6447 = _6440;
            }
            else
            {
                _6443 = _870._1654(_6440, _6449);
                _6447 = _870._1788(_6440, _6440.length - _6449);
            }
        }
        if (_415._3858)
        {
            _398.innerText = _6443;
            _397.innerText = "";
        }
        else
        {
            _397.innerText = _6443;
            _398.innerText = "";
        }
        _6440 = _6447;
    }
    else
    {
        _397.innerText = "";
        _398.innerText = "";
    }



    _399.innerText = _6440;
}



// ---- _360/_422.js ----
﻿class _3605
{
	
	
	_6451 = 0;
	_3614 = 0;
	_6452 = 0.2;
	_6453 = 0.2;
	_6126 = 0.5;
	_6233 = 0.3;
	_6454 = -0.2;
	_6455 = 0.0;
	_6230 = 0.2;
	_6231 = 0.0;
	_6456 = 1;
	_6232 = 0;
	_6227 = -0.2;
	_6228 = 0.2;

	_6417(_6099)
	{
		switch (_6099)
		{
			case "_2957":
				return [this._6451, this._3614];
			case "_9859":
			case "_9839":
			case "_9838":
				return [this._6126, this._6233];
			case "_1615":
				return [this._6456, this._6232];
		}
	}
	_6418(_6099, x, y)
	{
		switch (_6099)
		{
			case "_2957":
				this._6451 = x;
				this._3614 = y;
				break;
			case "_9859":
			case "_9839":
			case "_9838":
				this._6126 = x;
				this._6233 = y;
				break;
			case "_1615":
				this._6456 = x;
				this._6232 = y;
				break;
		}
	}
	_6419(_6099)
	{
		switch (_6099)
		{
			case "_2957":
				return [this._6452, this._6453];
			case "_9839":
				return [this._6454, this._6455];
			case "_9838":
				return [this._6230, this._6231];
			case "_1615":
				return [this._6227, this._6228];
		}
	}
	static _6229(_6457, _6458,_6459,_6460)
	{
		let _1868;
		_1868 = Math.sqrt(Math.pow(_6459, 2) + Math.pow(_6460, 2));
		let _1869;
		_1869 = Math.sqrt(Math.pow(_6457, 2) + Math.pow(_6458, 2));
		return [-_6459 * _1869 / _1868, -_6460 * _1869 / _1868];
    }
	_6420(_6099, _1008, _1009)
	{
		switch (_6099)
		{
			case "_2957":
				this._6452 = _1008;
				this._6453 = _1009;
				break;
			case "_9839":
				this._6454 = _1008;
				this._6455 = _1009;
				[this._6230, this._6231] = _3605._6229(this._6230, this._6231, this._6454, this._6455);
				break;
			case "_9838":
				this._6230 = _1008;
				this._6231 = _1009;
				[this._6454, this._6455] = _3605._6229(this._6454, this._6455,this._6230, this._6231);
				break;
			case "_1615":
				this._6227 = _1008;
				this._6228 = _1009;
				break;
		}
    }

	_6073(_1043)
	{
		_1043._1024(this._6451, this._3614, -this._6452, - this._6453, this._6452, this._6453);
		_1043._1024(this._6126, this._6233, this._6454, this._6455, this._6230, this._6231);
		_1043._1024(this._6456, this._6232, this._6227, this._6228, - this._6227, -this._6228);
	}
	_6461(_1043)
	{
		_1043._1024(0, this._3614, -this._6452 * 2, -this._6453, this._6452 * 2, this._6453);
		_1043._1024(1, this._6233, this._6454 * 2, this._6455, this._6230 * 2, this._6231);
	}
	_6462(_1043)
	{
		_1043._1024(0, this._6233, this._6454 * 2, this._6455, this._6230 * 2, this._6231);
		_1043._1024(1, this._6232, this._6227 * 2, this._6228, -this._6227 * 2, -this._6228);
	}



	
	
	_6301()
	{
		
		this._6126 = 0.6345477165206386;
		this._6233 = 0.07588413803965939;
		this._6230 = 0.11466050068807576;
		this._6231 = -0.00795039983532135;
		this._6454 = -0.1212004435549754;
		this._6455 = 0.008403870388650422;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.029447852760736196;
		this._6453 = 0.3946515252074023;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.14044574383759478;
		this._6228 = 0.0509818944136127;

		this._6080(0.65);
	}
	
	
	_6302()
	{
		
		this._6126 = 0.6345477165206386;
		this._6233 = 0.2798941798941799;
		this._6230 = 0.11466050068807576;
		this._6231 = -0.029324582175198427;
		this._6454 = -0.1212004435549754;
		this._6455 = 0.03099718163944833;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0;
		this._6453 = 0.522668338925153;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.14044574383759478;
		this._6228 = 0.18804371895075228;

		this._6080(0.65);
	}
	_6299()
	{
		
		this._6126 = 0.774375802816237;
		this._6233 = 0.11352216856794137;
		this._6230 = 0.08512489876755468;
		this._6231 = -0.00487900220775028;
		this._6454 = -0.27889828871507716;
		this._6455 = 0.015985280289076642;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0;
		this._6453 = 0.19110152838271557;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.13146825895651992;
		this._6228 = 0.06365783546862351;
		this._6080(0.60);
	}
	_6463()
	{
		
		this._6299();
	}
	_6300()
	{
		
		this._6126 = 0.47190403835971906;
		this._6233 = 0.03289607074420257;
		this._6230 = 0.14916067484342233;
		this._6231 = 0.00008966847415580862;
		this._6454 = -0.12670008813019756;
		this._6455 = -0.0000761662119722053;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.04887971971099;
		this._6453 = 0.034868638972947764;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = 0;
		this._6228 = 0.03700743429041276;
	}
	_6303()
	{
		
		this._6302();
		this._6080(0.45);
	}
	
	
	_6306()
	{
		
		this._6126 = 0.447405750137893;
		this._6233 = 0.1;
		this._6230 = 0.1058385929505275;
		this._6231 = -0.045197598048214306;
		this._6454 = -0.11504996091859107;
		this._6455 = 0.04913124545686175;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.028838921282798833;
		this._6453 = 0.44859426485107895;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.19288931788931785;
		this._6228 = 0.034604565511598864;

		this._6080(0.5);
	}
	_6305()
	{
		
		this._6126 = 0.447405750137893;
		this._6233 = 0.1;
		this._6230 = 0.1058385929505275;
		this._6231 = -0.045197598048214306;
		this._6454 = -0.11504996091859107;
		this._6455 = 0.04913124545686175;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.028838921282798833;
		this._6453 = 0.44859426485107895;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.19288931788931785;
		this._6228 = 0.034604565511598864;

		this._6080(0.7);
	}
	
	
	_6304()
	{
		this._6126 = 0.18120465857645865;
		this._6233 = 0.022556447527332928;
		this._6230 = 0.050206549539341255;
		this._6231 = 0.06654372815463999;
		this._6454 = -0.06269603950418311;
		this._6455 = -0.08309729004320003;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.06674877989266713;
		this._6453 = 0.3395077666626721;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.1381919021406115;
		this._6228 = 0.07915341290564422;
	}
	
	
	_6309()
	{
		
		
		this._6126 = 0.44996896744251796;
		this._6233 = 0.2536232626647911;
		this._6230 = 0.14404456870817323;
		this._6231 = -0.005517275494624059;
		this._6454 = -0.12490117130322405;
		this._6455 = 0.004784034398945158;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.07796089011405763;
		this._6453 = 0.2210146660063743;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.21926324115898022;
		this._6228 = 0.187946867324691;
	}
	_6308()
	{
		
		this._6309();
		this._6080(0.675);
	}
	_6307()
	{
		
		this._6309();
		this._6080(0.06);
	}
	
	
	_6298()
	{
		
		
		
		
		
		this._6126 = 0.44996896744251796;
		this._6233 = 0.2842423856237824;
		this._6230 = 0.1442086907857264;
		this._6231 = -0.002672322213603803;
		this._6454 = -0.28933212747717363;
		this._6455 = 0.005361595526273425;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.09646760283231176;
		this._6453 = 0.24279859260664594;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.21926324115898022;
		this._6228 = 0.2106370897431996;
	}
	_6296()
	{
		
		
		this._6298();
		this._6080(0.7);
	}
	_6297()
	{
		
		
		this._6298();
		this._6080(0.7);
	}
	
	_6355()
	{
		this._6126 = 0.5023949351506574;
		this._6233 = 0.2184759727492791;
		this._6230 = 0.08477281579970625;
		this._6231 = -0.03607240432133333;
		this._6454 = -0.3448262544825515;
		this._6455 = 0.14672996237018565;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0;
		this._6453 = 0.4063193095088342;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.1941183045705116;
		this._6228 = 0.07830499558448872;
	}
	
	
	_6311()
	{
		
		
		
		
		this._3604 = _3605;
		this._6126 = 0.6274970622796708;
		this._6233 = 0.1945316891265189;
		this._6230 = 0.09829568145519241;
		this._6231 = 0.00612003508569912;
		this._6454 = -0.19319763537588272;
		this._6455 = -0.01202877165578722;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.3719153936545241;
		this._6453 = 0.04153743325147008;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.16995455382045221;
		this._6228 = 0.08843031562926514;
	}
	_6310()
	{
		
		
		this._6126 = 0.6274970622796708;
		this._6233 = 0.07392204186807717;
		this._6230 = 0.09829568145519241;
		this._6231 = 0.002325613332565666;
		this._6454 = -0.19319763537588272;
		this._6455 = -0.004570933229199144;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.3719153936545241;
		this._6453 = 0.01578422463555863;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.09446113276782064;
		this._6228 = 0.07336495135065157;
	}
	
	_6354()
	{
		this._6126 = 0.6366666666666667;
		this._6233 = 0.1645833333333333;
		this._6230 = 0.08295346032525777;
		this._6231 = 0.013186278245007971;
		this._6454 = -0.11078180108275182;
		this._6455 = -0.0176098700142531;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.21366666666666667;
		this._6453 = 0.08020833333333335;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.09066666666666667;
		this._6228 = 0.23645833333333333;
	}
	
	
	_6294()
	{
		
		

		
		
		
		
		this._6126 = 0.3921404341500455;
		this._6233 = 0.04144439896813093;
		this._6230 = 0.13932337100264114;
		this._6231 = -0.0835875260463372;
		this._6454 = -0.08458915330798661;
		this._6455 = 0.05074954764936676;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.0781162402705249;
		this._6453 = 0.07248597407031351;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.363172637490105;
		this._6228 = 0.08733617281814492;
	}
	
	
	_6295()
	{
		
		
		
		
		
		
		
		
		
		
		
		
		
		
		
		
		
		

		
		this._6126 = 0.5298129830160245;
		this._6233 = 0.1032677757197331;
		this._6230 = 0.08502686883790672;
		this._6231 = -0.002869631725166927;
		this._6454 = -0.11524319869670618;
		this._6455 = 0.00388942393868735;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.2291040877981144;
		this._6453 = 0.465379442346352;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.16977297103014743;
		this._6228 = 0.08519216575032997;
	}
	
	_6390()
	{
		this._6451 = 0;
		this._3614 = 1;
		this._6452 = 0.08952735985521353;
		this._6453 = 0;
		this._6126 = 0.5;
		this._6233 = 0.12499999999999964;
		this._6230 = 0.095237450962862025;
		this._6231 = -0.03188954055114684;
		this._6454 = -0.23551962147072305;
		this._6455 = 0.07886196494706846;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.07123927974580369;
		this._6228 = 0.16362716597103596;
	}
	
	_6247()
	{
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.3719153936545241;
		this._6453 = 0.07117509309662321;
		this._6126 = 0.5;
		this._6233 = 0.333333333333333;
		this._6454 = -0.1942425474703623;
		this._6455 = -0.004471368386264839;
		this._6230 = 0.19307479792105592;
		this._6231 = 0.004444487363101567;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.044653349001175076;
		this._6228 = 0.3146688326377026;
	}
	
	_6464()
	{
		this._6126 = 0.4699737887782459;
		this._6233 = 0.16870008296725947;
		this._6230 = 0.15533879101238351;
		this._6231 = -0.03763163519810088;
		this._6454 = -0.18962513308070358;
		this._6455 = 0.04593768102595506;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.1256795668166731;
		this._6453 = 0.48757576663320873;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.24186988342589044;
		this._6228 = 0.061715881724885444;
	}
	
	
	
	
	_6358()
	{
		this._6126 = 0.5456349206349206;
		this._6233 = 0.4447492163009401;
		this._6230 = 0.19047490192572405;
		this._6231 = -0.03188954055114684;
		this._6454 = -0.4710392429414461;
		this._6455 = 0.07886196494706846;
		this._6451 = 0;
		this._3614 = 1;
		this._6452 = 0.08952735985521353;
		this._6453 = 0;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.07123927974580369;
		this._6228 = 0.16362716597103596;
	}
	
	_6364()
	{
		this._6126 = 0.5;
		this._6233 = 0.3;
		this._6230 = 0.3616222466375768;
		this._6231 = 0.004931660008877792;
		this._6454 = -0.32962150404471074;
		this._6455 = -0.004495246641152116;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.06249806266493982;
		this._6453 = 0.2188087774294671;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.07058641191994341;
		this._6228 = 0.22507836990595612;
	}
	
	
	
	_6368()
	{
		this._6126 = 0.5;
		this._6233 = 0.12499999999999964;
		this._6230 = 0.19047490192572405;
		this._6231 = -0.03188954055114684;
		this._6456 = 1;
		this._6232 = 1;
		this._6227 = -0.07123927974580369;
		this._6228 = -0.16362716597103596;
	}
	
	
	_6329()
	{
		this._6126 = 0.46669084403545;
		this._6233 = 0.29166666666666635;
		this._6230 = 0.19307479792105592;
		this._6231 = 0.004444487363101567;
		this._6454 = -0.1942425474703623;
		this._6455 = -0.004471368386264839;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.25024238985224273;
		this._6453 = 0.17534175976328986;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.2093291456295947;
		this._6228 = 0.18966883263770262;
		this._6080(0.3);
	}
	_6465()
	{
		this._6126 = 0.34424186444361327;
		this._6233 = 0.20945767195767173;
		this._6230 = 0.19284465884807328;
		this._6231 = 0.009924431737281785;
		this._6454 = -0.1636303025724031;
		this._6455 = -0.008420963161390682;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.0933546347502019;
		this._6453 = 0.09628420537927644;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.2093291456295947;
		this._6228 = 0.13276818284639183;
	}
	_6330()
	{
		
		this._6465();
		this._6080(0.7);
	}
	_6331()
	{
		this._6465();
		this._6080(0.39);
	}
	_6332()
	{
		this._6465();
		this._6080(0.4);
	}
	_6333()
	{
		this._6465();
		this._6080(0.3);
	}
	
	
	
	
	_6359()
	{
		this._6126 = 0.6343172787563298;
		this._6233 = 0.09448459959827407;
		this._6230 = 0.15423524287126955;
		this._6231 = 0.0764804330240307;
		this._6454 = -0.12590021871895282;
		this._6455 = -0.06242998076310177;
		this._6451 = 0;
		this._3614 = 0;
		this._6452 = 0.44892884724377113;
		this._6453 = 0;
		this._6456 = 1;
		this._6232 = 0;
		this._6227 = -0.15369916152573027;
		this._6228 = 0.08130406975925622;
	}
	_2414(_2413)
	{
		let _2245;
		_2245 = Math.max(this._3614, this._6233, this._6232);
		let _2670;
		_2670 = _2413 / _2245;
		if (_2670 < 1e-8)
			_2670 = 1e-8;
		this._6080(_2670);
	}
	_6080(_6466)
	{
		this._3614 *= _6466;
		this._6453 *= _6466;
		this._6233 *= _6466;
		this._6455 *= _6466;
		this._6231 *= _6466;
		this._6232 *= _6466;
		this._6228 *= _6466;
	}
	_2759(_422)
	{
		for (let key in this)
			this[key] = _422[key];
	}
}
class _3626
{
	static _6467 = 0;
	static _6468 = 0;
	_6469 = 0.2;
	_6470 = 0.2;
	_6471 = -0.2;
	_6472 = 0;
	static _6473 = 1;
	static _6474 = 1;
	_6475()
	{
		this._6469 = 0.2;
		this._6470 = 0.2;
		this._6471 = -0.2;
		this._6472 = 0;
	}
	_6476()
	{
		this._6469 = 0.2;
		this._6470 = 0;
		this._6471 = -0.2;
		this._6472 = 0;
	}
	_6477()
	{
		this._6469 = 0.2;
		this._6470 = 0;
		this._6471 = -0.2;
		this._6472 = 0;
    }
	_6073(_1043)
	{
		_1043._1024(_3626._6467, _3626._6468, -this._6469, - this._6470, this._6469, this._6470);
		_1043._1024(_3626._6473, _3626._6474, this._6471, this._6472, - this._6471, -this._6472);
	}
}
class _3628
{
	static _6478 = 0;
	static _6479 = 1;
	_6480 = 0.2;
	_6481 = 0.0;
	_6482 = -0.2;
	_6483 = 0.0;
	static _6484 = 1;
	static _6485 = 0;
	_6476()
	{
		this._6480 = 0.2;
		this._6481 = 0.0;
		this._6482 = -0.2;
		this._6483 = 0.0;
	}
	_6477()
	{
		this._6480 = 0.2;
		this._6481 = 0.0;
		this._6482 = -0.2;
		this._6483 = 0.0;
	}
	_6073(_1043)
	{
		_1043._1024(_3628._6478, _3628._6479, -this._6480, - this._6481, this._6480, this._6481);
		_1043._1024(_3628._6484, _3628._6485, this._6482, this._6483, - this._6482, -this._6483);
    }
}



// ---- _360/_424.js ----
﻿
class _6534
{
    _6523 = -1;
    _6524 = -1;
    _6525 = null;

    _6526 = -1;
    _6527 = -1;
    _6528 = null;
}

class _6518
{
    static _864(_2282, _1051, _6535, _6536)
    {
        let _6517 = new _6534();
        let _362 = _2282[_1051];
        let _5933 = _362._3600;
        let _5934 = _362._3602;
        if (_362._3592 == "过度声带音")
        {
            let _1670;
            _1670 = new Array();
            _1670.length = _5934 - _5933 + 1;
            _1670.fill(1);
            _6517._6523 = _5933;
            _6517._6524 = _5934;
            _6517._6525 = _1670;
            return _6517;
        }

        
        do
        {
            let _6537, _6538;
            _6537 = -1;
            for (let _5430 = 0; _5430 < _2282.length; _5430++)
            {
                let _6437 = _2282[_5430];
                let _3859 = _6437._3592;
                if (_3859 != "爆破声带音" && _3859 != "英语bglr爆破音" && _3859 != "浊辅音" && _3859 != "清辅音后的浊辅音" && _3859 != "不送气破擦音后部" && _3859 != "普通声带音" && _3859 != "_9755" && _3859 != "浊辅音过度到元音" && _3859 != "_6374" && _3859 != "英语bglr过度音")
                {
                    if (_6537 != -1)
                        break;
                    else
                        continue;
                }
                if (_6537 == -1)
                    _6537 = _5430;
                _6538 = _5430;
            }
            if (_6537 == -1)
                break;
            if (_6537 != _1051)
                break;
            let _6539 = _6537;
            let _6540 = _6538;
            let _6541 = 0;
            for (let _6436 = _6539; _6436 <= _6540; _6436++)
            {
                let _6542 = _2282[_6436];
                if (_6436 != _6540)
                    if (!_6542._3594)
                        console.assert(0);
                if (_6436 != _6539)
                    if (!_6542._3593)
                        console.assert(0);
                _6541 += _6542._3587;
            }
            let _6543, _6544;
            _6543 = _2282[_6539];
            _6544 = _2282[_6540];
            let _6545 = _6543._3592;
            let _6546 = _6544._3592;
            let _6547;
            if (_6543._3593)
            {
                _6547 = 0;
            }
            else
            {
                switch (_6545)
                {
                    case "普通声带音":
                    case "浊辅音":
                    case "清辅音后的浊辅音":
                        _6547 = _6541 * 0.2;
                        break;
                    case "爆破声带音":
                    case "英语bglr爆破音":
                        _6547 = _6541 * 0.1;
                        break;
                    default:
                        _6547 = 0;
                        break;
                }
            }
            let _6548;
            if (_6544._3594)
            {
                _6548 = 0;
            }
            else
            {
                switch (_6546)
                {
                    case "普通声带音":
                    case "浊辅音":
                    case "清辅音后的浊辅音":
                    case "爆破声带音":
                        _6548 = _6541 * 0.2;
                        break;
                    default:
                        _6548 = 0;
                        break;
                }
            }
            let _6523, _6524;
            _6523 = _5933;
            _6524 = _6544._3602;
            function _6549(_6550)
            {
                return Math.round(_870._1058(_6523, _6524 + 1, 0., _6541, _6550));
            }

            let _6551, _6552;
            let _6553;
            if (_6547 == 0 || (!_6535))
            {
                _6551 = _6552 = _6523;
                _6553 = new Array();
            }
            else
            {
                _6551 = _6523;
                _6552 = _6549(_6547) - 1;
                let _1043 = new _1015();
                _6535._6073(_1043);
                _6553 = _1043._1059(_6551, _6552);
            }


            let _6554, _6555, _6556;
            if (_6548 == 0 || (!_6536))
            {
                _6554 = _6555 = _6524;
                _6556 = new Array();
            }
            else
            {
                _6554 = _6549(_6541 - _6548) - 1;
                _6555 = _6524;
                let _1043 = new _1015();
                _6536._6073(_1043);
                _6556 = _1043._1059(_6554, _6555);
            }

            let _6557;
            _6557 = new Array();
            let _6558;
            _6558 = _6555 - _6551 + 1;
            _6558 -= _6553.length;
            _6558 -= _6556.length;
            _6557.length = _6558;
            _6557.fill(1);

            let _2654;
            _2654 = [..._6553, ..._6557, ..._6556];

            _6517._6523 = _6551;
            _6517._6524 = _6555;
            _6517._6525 = _2654;
        }
        while (0);

        
        {
            let _6559;
            if (_6559 = _6432(_2282, _1051))
            {
                let _2115 = _6559._2115;
                let _6422 = _6559._6422;
                let _6423 = _6559._6423;
                let _6560, _6561;
                let _6437;
                if (_6559._6428)
                {
                    _6437 = _2282[_1051 - 1];
                    _6560 = _6437._3600;
                    _6561 = _6437._3602;
                }
                else
                {
                    _6437 = _362;
                    _6560 = _5933;
                    _6561 = _5934;
                }
                let _6028;
                _6028 = Math.round((_6437._3603 - _6437._3601) * _2115 / _6437._3587);
                _6561 = _6560 + _6028 - 1;
                let _1043 = new _1015();
                if (_6422)
                {
                    _6422._6073(_1043);
                    _6517._6526 = _6560;
                    _6517._6527 = _6561;
                    _6517._6528 = _1043._1059(_6560, _6561);
                }
                if (_6423)
                {
                    if (_6559._6430)
                        _6423._6461(_1043);
                    else if (_6559._6431)
                        _6423._6462(_1043);
                    else
                        _6423._6073(_1043);
                    _6517._6523 = _6560;
                    _6517._6524 = _6561;
                    _6517._6525 = _1043._1059(_6560, _6561);
                }
            }
        }
        

        return _6517;
    }
}


// ---- _741.js ----
﻿class _8758
{
	_2973 = false;
	_3432 = "";
	_2558 = 0;
	_2528 = "";
	_3355 = false

	_2759(_2526)
	{
		_870._1771(this, _2526);
	}
	_8720()
	{
		let _3375 = new _1641();
		_3375._1669();
		_3375._1675(F("节拍结束"), this._2973);
		_3375.String(F("节拍方式"), this._3432);
		_3375._1678(F("音节在眼睛曲线的的时间点"), this._2558);
		_3375.String(F("句子中间特色"), this._2528);
		_3375._1675(F("眼睛之间停顿"), this._3355);
		return _3375._1695();
	}
	_8733(_1227)
	{
		let _1697 = JSON.parse(_1227);
		let _2084;
		_2084 = _1697[F("节拍结束")]; if (_2084 !== undefined) this._2973 = _2084;
		_2084 = _1697[F("节拍方式")]; if (_2084 !== undefined) this._3432 = _2084;
		_2084 = _1697[F("音节在眼睛曲线的的时间点")]; if (_2084 !== undefined) this._2558 = _2084;
		_2084 = _1697[F("句子中间特色")]; if (_2084 !== undefined) this._2528 = _2084;
		_2084 = _1697[F("眼睛之间停顿")]; if (_2084 !== undefined) this._3355 = _2084;
	}
}
class _2139
{
	_2140 = 0x3c;
	_7010()
	{
		return Math.round(this._2140);
	}
	_2141=0.5;
	_3093 = 0.09375;
	_3094 = 0.09375;

	
	_8694 = true;
	_7898 = 0;
	_7899 = 0.09375;
	_8695 = true;
	_7900 = 0.09375;
	_7901 = 0;

	
	
	
	
	_8716 = 0;
	_8718 = 0.09375;
	_8717 = 0;
	_8719 = 0.09375;

	_2143 = false;
	
	
	_7771 = new Array();
	_6579 = new _8758();
	_2125 = new _3513();
	
	
	_8031 = "";
	_8693(_741)
	{
		this._7771.length = _741._7771.length;
		for (let _1051 = 0; _1051 < this._7771.length; _1051++)
			this._7771[_1051] = _741._7771[_1051];
	}
	_2759(_741)
	{
		for (let key in this)
		{
			if (this[key] === this._7771)
				this._8693(_741);
			else if (this[key] === this._9080)
				this._9080._2759(_741._9080);
			else
				this[key] = _741[key];
		}
	}
	_8677(_741)
	{
		for (let key in this)
		{
			if (this[key] === this._7771)
				this._8693(_741);
			else if (this[key] === this._2125 || this[key] === this._2143)
				continue;
			else
				this[key] = _741[key];
		}
	}
	_5979()
	{
		if (this._2143)
			return false;
		return this._2125._2126;
	}
	_5978()
	{
		return this._2143;
	}
	_7876()
	{
		if (this._2143)
			return "";
		return this._2125._2149;
	}
	_7873()
	{
		if (this._2143)
			return L("⌒");
		let _857;
		_857 = this._2125._2150;
		_857 += this._2125._2190();
		return _857;
	}
	_2142()
	{
		let _6625;
		_6625 = this._2141;
		if (this._3093 + this._3094 > _6625 * 0.7)
		{
			let _9081, _9082;
			_9081 = this._3093;
			_9082 = this._3094;
			let _9083;
			_9083 = _9081 + _9082;
			this._3093 = _6625 * 0.7 * _9081 / _9083;
			this._3094 = _6625 * 0.7 * _9082 / _9083;
		}
		if (this._7898 + this._7899 + this._7900 + this._7901 > _6625)
		{
			let _9084, _9085, _9086, _9087;
			_9084 = this._7898;
			_9085 = this._7899;
			_9086 = this._7900;
			_9087 = this._7901;
			let _9083;
			_9083 = (_9084 + _9085 + _9086 + _9087);
			this._7898 = _6625 * _9084 / _9083;
			this._7899 = _6625 * _9085 / _9083;
			this._7900 = _6625 * _9086 / _9083;
			this._7901 = _6625 * _9087 / _9083;
		}
	}
}
function _8798()
{
	if (!_870._1749())
		return new _2139();
	return parent._8798();
}



// ---- _729.js ----
﻿class _8752
{
	_2140 = 0x3c;
	_2141 = 0.5;
	_3093 = 0.09375;
	_3094 = 0.09375;
	_8753 = "";
	_2838(_741)
	{
		this._2140 = _741._2140;
		this._2141 = _741._2141;
		this._3093 = _741._3093;
		this._3094 = _741._3094;
		this._8753 = _741._8031;
	}
}
function _3092()
{
	if (_870._1749())
		return parent._3092();
	return new _8752();
}
class _8754
{
	_7698;
	_7699;
	_7700;
	_7701;
}
class _2804
{
	_8755 = -1;
	_8756 = 0x3c;
	_2974 = 0;
	_8757 = new _3513();
	_2975 = new Array();

	_2970 = true;
	_3084 = 0;
	_3087 = 0.09375;
	_2586 = new _3513();
	_2979 = 0x3c;
	_2980 = 0.5;
	_2981 = 0.09375;
	_2982 = 0.09375;
	_2527 = new _8758();
	_6141 = -1;
	_8759 = -1;
	_2927 = new Array();
	_2976 = new Array();

	_2971 = true;
	_3088 = 0.09375;
	_3085 = 0;

	_6681 = 0;
	_6586 = 0.09375;
	_6690 = 0;
	_6587 = 0.09375;

	_8760 = -1;
	_8761 = 0x3c;
	_2978 = 0;
	_8762 = new _3513();
	_2977 = new Array();

	_8763 = "";

	_2956()
	{
		return this._2974 + this._3086() + this._2978;
	}
	_3086()
	{
		let _1650;
		_1650 = this._2980;
		for (let _1051 = 0; _1051 < this._2976.length; _1051++)
			_1650 += this._2976[_1051]._2141;
		return _1650;
	}
	static _2805(_2512,_1051,_8764,_8765)
	{
		let _390;
		_390 = _2512[_1051];
		let _415;
		if (_8764 == '_9934')
		{
			if (_390._2974 == 0)
				return "";
			_415 = _390._8757;
		}
		else
		{
			if (_390._2978 == 0)
				return "";
			_415 = _390._8762;
		}
		let _1650;
		_1650 = _415._2150;
		if (_8765)
		{
			if (_1650 == ',' || _1650 == '.' || _1650 == L('。') || _1650 == L('，') || _1650 == L('、'))
				_1068(_8765, false);
			else
				_1068(_8765, true);
        }
		return _1650;
    }
};
function _8766()
{
	if (_870._1749())
		return parent._8766();
	return new _2804();
}
class _1538
{   
	static _8767(_1475, _1476)
	{
		for (let _7887 = 0; _7887 < _1476.length; _7887++)
		_1475.push(_1476[_7887]);
	}
	static _2161(_1154)
	{
		let _735;
		_735 = "";
		if (_1154._1534)
		{
			let _1050;
			_1050 = _1154._2134.length;
			for (let _1480 = 0; _1480 < _1050; _1480++)
			{
				let _741;
				_741 = _1154._2134[_1480];
				if (_741._5979())
					_735 += _741._2125._2147;
				else
					_735 += "X";

			}
			return _735;
		}
		let _2183;
		_2183 = _1154._2134;
		let _8768;
		_8768 = false;
		let _8769 = new Array();
		for (let _1233 = 0; _1233 < _2183.length; _1233++)
		{
			let _741;
			_741 = _2183[_1233];
			if (_741._2143)
			{
				
				let _8770;
				_8770 = new Array();
				for (let _8771 = _1233 + 1; _8771 < _2183.length; _8771++)
				{
					let _8772;
					_8772 = _2183[_8771];
					if (_8772._2143)
						continue;
					let _8773;
					_8773 = _8772._2125;
					if (_8773._2146 == 0)
						break;
					_8770.push(_8773);
				}
				_735 = _3504._3577(_735, _8769, _8770);
				continue;
			}
			let _415;
			_415 = _741._2125;
			if (_415._2146 != 0)
			{
				_8769.push(_415);
				continue;
			}
			_8769.length = 0;
			_8769.push(_415);
			let _3527;
			_3527 = _415._2147;
			
			if (_735)
			{
				if ((!_8768) && (_870._1752(_3527)))
					_735 += " ";
				else if (_8768 && (!_870._1752(_3527)))
					_735 += " ";
			}
			
			if (_8768 && _870._1752(_3527) && _3527 != ',' && _3527 != '.')
				if (!_870._1653(_735, " "))
					_735 += " ";
			_735 += _3527;
			_8768 = _870._1752(_3527);
		}
		[_735] = _3575._3576(_735);
		return _735;
	}
	static _1539(_1154, _7688)
	{
		if (_7688)
			_7688.length = 0;
		
		
		let _735;
		_735 = "";
		let _2183;
		_2183 = _1154._2134;
		let _8768;
		_8768 = null;
		let _1233;
		function _8774(_3527)
		{
			if (_7688)
			{
				let _8775 = new _8754();
				_7688.push(_8775);
				_8775._7700 = _1233;
				_8775._7701 = _1233;
				_8775._7698 = _735.length;
				_8775._7699 = _735.length + _3527.length - 1;
			}
		}
		function _8776()
		{
			if (_7688 && _7688.length)
				_7688[_7688.length - 1]._7701 = _1233;
        }
		for (_1233 = 0; _1233 < _2183.length; _1233++)
		{
			let _741;
			_741 = _2183[_1233];
			if (_741._2143)
			{
				_8776();
				
				continue;
			}
			let _415;
			_415 = _741._2125;
			if (_870._1752(_415._2147))
			{
				
				
				if ((_8768==false) && _415._2146==0)
					if (!_870._1653(_735, " "))
						_735 += " ";
				
				let _3527;
				_3527 = _415._2150;
				_8774(_3527);
				_735 += _3527;
				
				let _8777;
				_8777 = false;
				for (let _8778 = _1233 + 1; _8778 < _2183.length; _8778++)
				{
					let _8779;
					_8779 = _2183[_8778];
					if (_8779._2143)
						continue;
					let _8780;
					_8780 = _8779._2125;
					let _8781;
					_8781 = _8780._2150;
					if (_8781 == "," || _8781 == ".")
						_8777 = true;
					break;
				}
				if (!_8777)
					if (_415._2148 || _415._2126)
						if (!_870._1653(_735, " "))
							_735 += " ";
				
			}
			let _3527;
			_3527 = _415._2147;
			if (_415._2146 != 0)
			{
				if (!_870._1752(_3527))
					_8776();
				continue;
			}
			
			if (_735)
			{
				if (!_870._1653(_735, " "))
					if (_8768 && (!_870._1752(_3527)))
						_735 += " ";
			}
			let _8782;
			_8782 = _870._1752(_3527);
			if (!_8782)
			{
				
				_8774(_3527);
				_735 += _3527;
			}
			_8768 = _8782;
		}
		let _3574;
		[_735, _3574] = _3575._3576(_735);
		if (_3574 != -1 && _7688)
		{
			for (let _8783 = 0; _8783 < _7688.length; _8783++)
			{
				let _8775 = _7688[ _8783];
				_8775._7698 = _870._1781(_8775._7698, _3574);
				_8775._7699 = _870._1781(_8775._7699, _3574);
            }
		}
		return _735;
	}
	static _2510(_1154)
	{
		let _2183 = _1154._2134;
		let _735 = new Array();
		{
			if (_2183.length == 1)
			{
				let _741;
				_741 = _2183[0];
				if (_741._5979())
				{
					let _390;
					_390 = _8766();
					_735.push(_390);
					_390._2970 = _741._8694;
					_390._3084 = _741._7898;
					_390._3087 = _741._7899;
					_390._6681 = _741._8716;
					_390._6586 = _741._8718;
					_390._2586._2759(_741._2125);
					_390._2527._2759(_741._6579);
					_390._6141 = 0;
					_390._8759 = 0;
					_1538._8767(_390._2927, _741._7771);
					_390._2979 = _741._2140;
					_390._2980 = _741._2141;
					_390._2981 = _741._3093;
					_390._2982 = _741._3094;
					_390._2971 = _741._8695;
					_390._3088 = _741._7900;
					_390._3085 = _741._7901;
					_390._6690 = _741._8717;
					_390._6587 = _741._8719;
					_390._8763 = _741._8031;
					return _735;
				}
			}
		}
		for (let _6903 = 0; _6903 < _2183.length; _6903++)
		{
			let _741;
			_741 = _2183[_6903];
			if (_741._2143)
			{
				let _390;
				_390 = _735[_735.length - 1];
				_390._8759 = _6903;
				_1538._8767(_390._2927, _741._7771);
				_390._2971 = _741._8695;
				_390._3088 = _741._7900;
				_390._3085 = _741._7901;
				_390._6690 = _741._8717;
				_390._6587 = _741._8719;
				let _8784 = _3092();
				_390._2976.push(_8784);
				_8784._2838(_741);
				continue;
			}
			if (_741._5979())
			{
				let _8785;
				_8785 = false;
				if (_735.length == 0)
				{
					_735.push(_8766());
					_8785 = true;
				}
				let _390;
				_390 = _735[_735.length - 1];
				if (_8785)
				{
					_390._8755 = _6903;
					_390._2974 = _741._2141;
					_390._8756 = _741._2140;
					_390._8757._2759(_741._2125);
					_1538._8767(_390._2975, _741._7771);
				}
				else
				{
					_390._8760 = _6903;
					_390._2978 = _741._2141;
					_390._8761 = _741._2140;
					_390._8762._2759(_741._2125);
					_1538._8767(_390._2977, _741._7771);
				}
				continue;
			}
			let _390;
			_390 = null;
			if (_735.length)
			{
				let _2821;
				_2821 = _735[_735.length - 1];
				if (_2821._8755 != -1 && _2821._6141 == -1)
					_390 = _2821;
			}
			if (!_390)
			{
				_390 = _8766();
				_735.push(_390);
			}
			_390._2970 = _741._8694;
			_390._3084 = _741._7898;
			_390._3087 = _741._7899;
			_390._6681 = _741._8716;
			_390._6586 = _741._8718;
			_390._2586._2759(_741._2125);
			_390._2527._2759(_741._6579);
			_390._6141 = _6903;
			_390._8759 = _6903;
			_1538._8767(_390._2927, _741._7771);
			_390._2979 = _741._2140;
			_390._2980 = _741._2141;
			_390._2981 = _741._3093;
			_390._2982 = _741._3094;
			_390._2971 = _741._8695;
			_390._3088 = _741._7900;
			_390._3085 = _741._7901;
			_390._6690 = _741._8717;
			_390._6587 = _741._8719;
			_390._8763 = _741._8031;
		}
		return _735;
	}
	static _2801(_727, _2512,_8786,_8787)
	{
		
		
		
		
        
        
        
        
        
        
        
        
        
        
        
        
        
        

		
		
		
		
		

		let _2800 = new Array();
		_2800.length = _2512.length;
		_2800[-1] = "";
		if (_2512.length == 0)
			return _2800;

		let _7688 = new Array();
		let _8788;
		_8788 = _1538._1539(_727, _7688);

		function _8789(_2485)
		{
			let _390;
			_390 = _2512[_2485];
			let _8115, _8116;
			_8115 = _390._6141;
			_8116 = _390._8759;
			if (_390._8760 != -1)
				if (_390._8762._2150[0] == F("ッ"))
					_8116++;
			for (let _8790 = 0; _8790 < _7688.length; _8790++)
			{
				let _8791 = _7688[_8790];
				if (_8791._7700 == _8115 && _8791._7701 == _8116)
					return [_8791._7698, _8791._7699];
			}
			console.assert(0);
			return [0, 0];
		}

		{
			let _7698, _7699;
			[_7698, _7699] = _8789(0);
			if (_7698 > 0)
				_2800[-1] = _870._1654(_8788, _7698);
			[_7698, _7699] = _8789(_2512.length - 1);
			_2800[_2512.length - 1] = _870._1788(_8788, _8788.length - _7699 - 1);
		}
		for (let _2485 = 0; _2485 < _2512.length - 1; _2485++)
		{
			let _8792, _8793;
			[_8792, _8793] = _8789(_2485);
			let _8794, _8795;
			[_8794, _8795] = _8789(_2485 + 1);
			let _8796, _8797;
			_8796 = _8793 + 1;
			_8797 = _8794 - 1;
			if (_8796 > _8797)
				_2800[_2485] = "";
			else
				_2800[_2485] = _8788.substring(_8796, _8797+1);
		}
		return _2800;
	}
	static _2553(_1154, _2512)
	{
		let _2183;
		_2183 = _1154._2134;
		_2183.length = 0;
		if (_2512.length==1)
		{
			let _390;
			_390 = _2512[0];
			if (_390._2586._2126)
			{
				let _741;
				_741 = _8798();
				_2183.push(_741);
				_741._8694 = _390._2970;
				_741._7898=_390._3084;
				_741._7899=_390._3087;
				_741._8716=_390._6681;
				_741._8718 = _390._6586;
				_741._2125._2759(_390._2586);
				_741._6579._2759(_390._2527);
				_1538._8767(_741._7771, _390._2927);
				_741._2140=_390._2979 ;                   
				_741._2141=_390._2980 ;                   
				_741._3093=_390._2981 ;            
				_741._3094=_390._2982 ;            
				_741._8695=_390._2971 ;            
				_741._7900=_390._3088 ;         
				_741._7901=_390._3085 ;         
				_741._8717=_390._6690 ;    
				_741._8719=_390._6587 ;  
				_741._8031 = _390._8763;
				return;
			}
		}
		for (let _2485 = 0; _2485 < _2512.length; _2485++)
		{
			let _390 = _2512[_2485];

			if (_390._2974 != 0)
			{
				let _741;
				_741 = _8798();
				_2183.push(_741);
				_741._2140 = _390._8756;
				_741._2141 = _390._2974;
				_741._2142();
				_741._2125._2759(_390._8757);
				_1538._8767(_741._7771 , _390._2975)
			}

			let _741;
			_741 = _8798();
			_2183.push(_741);
			_741._2140 = _390._2979;
			_741._2141 = _390._2980;
			_741._3093 = _390._2981;
			_741._3094 = _390._2982;
			_741._8694 = _390._2970;
			_741._7898 = _390._3084;
			_741._7899 = _390._3087;
			_741._8716 = _390._6681;
			_741._8718 = _390._6586;
			_741._8031 = _390._8763;
			_741._2125._2759(_390._2586)
			_741._6579._2759(_390._2527);

			let _3089;
			_3089 = _390._2976;
			let _8799;
			_8799 = _741;
			for (let _3083 = 0; _3083 < _3089.length; _3083++)
			{
				let _8800;
				_8800 = _3089[_3083];
				let _741;
				_741 = _8798();
				_2183.push(_741);
				_8799 = _741;
				_741._2143 = true;
				_741._2140 = _8800._2140;
				_741._2141 = _8800._2141;
				_741._2142();
				_741._3093 = _8800._3093;
				_741._3094 = _8800._3094;
				_741._8031 = _8800._8753;
			}
			_8799._8695 = _390._2971;
			_8799._7900 = _390._3088;
			_8799._7901 = _390._3085;
			_8799._8717 = _390._6690;
			_8799._8719 = _390._6587;
			if (_3089.length)
			{
				_741._2142();
				_8799._2142();
			}

			let _7886 = _390._2927;
			for (let _8801 = 0; _8801 < _7886.length; _8801++)
			{
				let _892 = _7886[_8801];
				
				_741._7771.push(_892);
			}

			if (_390._2978 != 0)
			{
				let _741;
				_741 = _8798();
				_2183.push(_741);
				_741._2140 = _390._8761;
				_741._2141 = _390._2978;
				_741._2142();
				_741._2125._2759(_390._8762);
				_1538._8767(_741._7771, _390._2977)
			}
		}
	}

	static _8802(_2512,_1233)
	{
		for (let _2485 = 0; _2485 < _2512.length; _2485++)
		{
			let _390 = _2512[_2485];
			if (_1233 == _390._8755)
				return _2485;
			if (_390._6141 <= _1233 && _1233 <= _390._8759)
				return _2485;
			if (_1233 == _390._8760)
				return _2485;
		}
		return -1;
    }


	static _2816(_2512)
	{
		let _2937;
		_2937 = 0;
		for (let _1051 = 0; _1051 < _2512.length; _1051++)
		{
			let _390;
			_390 = _2512[_1051];
			let _335;
			_335 = _390._2527;
			if (_335._2973)
				_2937++;
		}
		return _2937;
	}
	static _2817(_2512, _2938)
	{
		let _3059;
		_3059 = 0;
		let _8803;
		_8803 = -1;
		for (let _2485 = 0; _2485 < _2512.length; _2485++)
		{
			let _390;
			_390 = _2512[_2485];
			let _335;
			_335 = _390._2527;
			if (_335._2973)
			{
				if (_3059 == _2938)
					return [_8803 + 1, _2485];
				_8803 = _2485;
				_3059++;
			}
		}
		return [null, null];
	}
	static _8804(_2512, _2938)
	{
		let _3076, _3077;
		[_3076, _3077] = _1538._2817(_2512, _2938);
		let _335;
		_335 = _2512[_3077]._2527;
		return _335;
	}
	static _8805(_2512, _3517)
	{
		let _3059;
		_3059 = 0;
		for (let _8806 = 0; _8806 < _2512.length; _8806++)
		{
			if (_8806 == _3517)
				return _3059;
			let _390;
			_390 = _2512[_8806];
			let _335;
			_335 = _390._2527;
			if (_335._2973)
				_3059++;
		}
		return -1;
	}

}



// ---- _730.js ----
﻿





























































class _1230
{
	static _8807(_6935, _8670)
	{
		_6935.length = _8670.length;
		for (let _1051 = 0; _1051 < _6935.length; _1051++)
		{
			let _2113 = new _2139();
			_6935[_1051] = _2113;
			_2113._2759(_8670[_1051]);
		}
	}
	static _8808(_8670)
	{
		let _6935;
		_6935 = new Array();
		_1230._6902(_6935, _8670);
		return _6935;
	}
	static _6902(_6935, _8670)
	{
		if (!_8670)
			return this._8808(_6935);
		else
			this._8807(_6935, _8670);
	}
	
	
	
	
	static _8645(_2133, _6862, _8809, _8810, _8811, _8812)
	{
		for (let _1233 = 0; _1233 < _2133.length; _1233++)
			_2133[_1233]._8813 = false;
		for (let _1233 = 0; _1233 < _6862.length; _1233++)
			_6862[_1233]._8813 = false;

		for (let _1874 = 0; _1874 < _6862.length; _1874++)
		{
			let _2137;
			_2137 = _6862[_1874];
			if (_2137._2143)
				continue;
			for (let _1873 = 0; _1873 < _2133.length; _1873++)
			{
				let _2138;
				_2138 = _2133[_1873];
				if (_2138._2143)
					continue;
				if (_2137._2125._6145(_2138._2125))
				{
					let _8814 = new Array();
					_8814.push(_2138);
					_2138._8813 = true;
					for (let _8815 = 1; true; _8815++)
					{
						let _8816;
						let _8817;
						_8817 = _1873 + _8815;
						if (_8817 >= _2133.length)
							break;
						_8816 = _2133[_8817];
						if (!_8816._2143)
							break;
						_8816._8813 = true;
						_8814.push(_8816);
					}
					let _8818 = new Array();
					_8818.push(_2137);
					_2137._8813 = true;
					for (let _8815 = 1; true; _8815++)
					{
						let _8819;
						let _8820;
						_8820 = _1874 + _8815;
						if (_8820 >= _6862.length)
							break;
						_8819 = _6862[_8820];
						if (!_8819._2143)
							break;
						_8819._8813 = true;
						_8818.push(_8819);
					}
					if (_8809)
						_8809(_8814, _8818);
				}
			}
		}

		{
			let _1874 = -1;
			let _1873 = -1;
			while (true)
			{
				let _2138;
				_2138 = null;
				for (_1873++; _1873 < _2133.length; _1873++)
				{
					_2138 = _2133[_1873];
					if (!_2138._8813)
						break;
				}
				if (_1873 >= _2133.length)
					_2138 = null;
				let _2137;
				_2137 = null;
				for (_1874++; _1874 < _6862.length; _1874++)
				{
					_2137 = _6862[_1874];
					if (!_2137._8813)
						break;
				}
				if (_1874 >= _6862.length)
					_2137 = null;
				if (_2138 == null && _2137 == null)
					break;
				else if (_2138 != null && _2137 != null)
				{
					_8810(_2138, _2137);
					_2138._8813 = true;
					_2137._8813 = true;
				}
				else if (_2138)
				{
					if (_8811)
						_8811(_2138);
					_2138._8813 = true;
				}
				else
				{
					if (_8812)
						_8812(_2137);
					_2137._8813 = true;
				}
			}
		}
		for (let _1233 = 0; _1233 < _2133.length; _1233++)
			delete _2133[_1233]._8813;
		for (let _1233 = 0; _1233 < _6862.length; _1233++)
			delete _6862[_1233]._8813;
	}

	static _8821(_727, _1233)
	{
		let _2183;
		_2183 = _727._2134;
		let _3005;
		_3005 = 0;
		for (let _6436 = 0; _6436 < _2183.length; _6436++)
		{
			let _741;
			_741 = _2183[_6436];
			if (_6436 == _1233)
				return [_3005, _3005 + _741._2141];
			_3005 += _741._2141;
		}
		return null;

	}
	static _8557(_727, _1233)
	{
		let _3005, _3007;
		[_3005, _3007] = this._8821(_727, _1233);
		_3005 = Math.round(_3005 * 60 * _1195._1870 / _727._1559);
		_3007 = Math.round(_3007 * 60 * _1195._1870 / _727._1559) - 1;
		return [_3005, _3007];
	}

	static _2424(_727)
	{
		let _2183;
		_2183 = _727._2134;
		let _1650;
		_1650 = 0;
		for (let _1051 = 0; _1051 < _2183.length; _1051++)
		{
			let _741;
			_741 = _2183[_1051];
			_1650 += _741._2141;
		}
		return _1650;
	}
	static _1241(_727)
	{
		return Math.round(_1230._2424(_727) * 60 * _1195._1870 / _727._1559);
	}
	static _6997(_2942,_1051)
	{
		let _8822,_8823;
		_8823 = _8822 = 0;
		for (let _1480 = 0; _1480 < _2942.length; _1480++)
		{
			let _727;
			_727 = _2942[_1480];
			if (_727._961)
			{
				if (_1480 == _1051)
					return [_8823, _8823 + this._1241(_727) - 1];
				continue;
			}
			if (_1480 == _1051)
				return [_8822, _8822 + this._1241(_727) - 1];
			_8823 = _8822;
			_8822 += this._1241(_727);
		}
		return null;
	}
	static _1231(_1051)
	{
		return this._6997(_874, _1051);
	}
	static _8824(_2942)
	{
		let _8822;
		_8822 = 0;
		for (let _1480 = 0; _1480 < _2942.length; _1480++)
		{
			let _727;
			_727 = _2942[_1480];
			if (_727._961)
				continue;
			_8822 += this._1241(_727);
		}
		return _8822;
	}
	static _7782()
	{
		return this._8824(_874);
	}


	static _8825(_8826)
	{
		
		if ((0x2e80 <= _8826 && _8826 <= 0xa4cf) ||
			(0xf900 <= _8826 && _8826 <= 0xfaff) ||
			(0xfe30 <= _8826 && _8826 <= 0xfe4f))
			return false;
		return true;
	}
	static _8827(_5961)
	{
		if (_5961.length == 0)
			return true;
		return _1230._8825(_5961.charCodeAt(_5961.length - 1))
	}
	static _8828(_2080)
	{
		for (let _1051 = 0; _1051 < _874.length; _1051++)
			if (_874[_1051]._1237() == _2080)
				return _1051;
		return -1;
	}
	static _8829(_2512, _1051, _5916)
	{
		let _360;
		_360 = _2512[_1051]._2586;
		
		
		if (_5916 == "_1795")
		{
			if (_1051 + 1 >= _2512.length)
				return false;
			let _8830;
			_8830 = _2512[_1051 + 1]._2586;
			
			
			if (_2167._5419(_8830))
				return false;
			if (_2167._5422(_360))
				return false;
			return true;
		}
		else
		{
			if (_1051 - 1 < 0)
				return false;
			let _8831;
			_8831 = _2512[_1051 - 1]._2586;
			
			
			if (_2167._5422(_8831))
				return false;
			if (_2167._5419(_360))
				return false;
			return true;
		}
	}
	static _6655(_2512, _2485)
	{
		let _8832;
		_8832 = _2485 - 1;
		if (_8832 < 0)
			return false;
		let _8833 = _2512[_8832];
		return _8833._2971;
	}
	static _6657(_2512, _2485)
	{
		let _8834;
		_8834 = _2485 + 1;
		if (_8834 >= _2512.length)
			return false;
		let _6195 = _2512[_8834];
		return _6195._2970;
	}
	static _6389(_2512, _1051, _5916)
	{
		let _8835, _8836;
		if (_5916 == "_1795")
		{
			if (_1051 == _2512.length - 1)
				return false;
			_8835 = _2512[_1051];
			_8836 = _2512[_1051 + 1];
		}
		else
		{
			if (_1051 == 0)
				return false;
			_8835 = _2512[_1051 - 1];
			_8836 = _2512[_1051];
		}
		let _3435;
		_3435 = (_8835._2978 || _8836._2974) ? true : false;
		let _8837;
		_8837 = _8836._2970;
		if (!_8837)
		{
			if (_8836._3084 == 0)
				_8837 = true;
		}
		let _8838;
		_8838 = (!_8835._2971) || (!_8837);
		if (_3435 || _8838)
			return false;
		return true;
	}
	static _6194(_2512, _1051, _5916)
	{
		let _8835, _8836;
		if (_5916 == "_1795")
		{
			if (_1051 == _2512.length - 1)
				return false;
			_8835 = _2512[_1051];
			_8836 = _2512[_1051 + 1];
		}
		else
		{
			if (_1051 == 0)
				return false;
			_8835 = _2512[_1051 - 1];
			_8836 = _2512[_1051];
		}
		let _3435;
		_3435 = (_8835._2978 || _8836._2974) ? true : false;
		let _8838;
		_8838 = (!_8835._2971) || (!_8836._2970);
		if (_3435 || _8838)
			return false;
		return true;
	}
	static _6397(_2512, _1051, _5916)
	{
		let _8835, _8836;
		if (_5916 == "_1795")
		{
			if (_1051 == _2512.length - 1)
				return false;
			_8835 = _2512[_1051];
			_8836 = _2512[_1051 + 1];
		}
		else
		{
			if (_1051 == 0)
				return false;
			_8835 = _2512[_1051 - 1];
			_8836 = _2512[_1051];
		}
		let _3435;
		_3435 = (_8835._2978 || _8836._2974) ? true : false;
		let _8839;
		_8839 = _2167._5422(_8835._2586) || _2167._5419(_8836._2586);
		let _8838;
		_8838 = (!_8835._2971) || (!_8836._2970);
		if (_3435 || _8839 || _8838)
			return false;
		return true;
	}
	static _6614(_2512, _1051, _5916)
	{
		if (_5916 == "_1794")
			return _1230._6397(_2512, _1051, _5916);
		else
		{
			
			
			
			let _8840;
			{
				_8840 = false;
				let _2286 = _2512[_1051]._2586._2280._2287;
				if (_2286._2288 && _2286._3592 == "过度到浊辅音前声带音")
					_8840 = true;
			}
			
			if (_8840)
				return true;
			return _1230._6397(_2512, _1051, _5916);
		}
	}
	static _6685(_2512, _1051, _5916)
	{
		if (_5916 == "_1794")
		{
			
			if (_1051 - 1 >= 0)
			{
				let _8841;
				{
					_8841 = false;
					let _8842 = _2512[_1051 - 1]._2586._2280._2287;
					if (_8842._2288 && _8842._3592 == "过度到浊辅音前声带音")
						_8841 = true;
				}
				if (_8841)
					return true;
			}
			
			return _1230._6397(_2512, _1051, _5916);
		}
		else
		{
			
			let _8840;
			{
				_8840 = false;
				let _2286 = _2512[_1051]._2586._2280._2287;
				if (_2286._2288 && _2286._3592 == "过度到浊辅音前声带音")
					_8840 = true;
			}
			if (_8840)
				return true;
			
			return _1230._6397(_2512, _1051, _5916);
		}
	}
	static _6669(_2512, _2485)
	{
		let _8843;
		_8843 = _2167._5853(_2512, _2485);
		let _390 = _2512[_2485];
		let _6668;
		_6668 = _390._3086() - _390._3085 - _390._3088;
		_390._3084 = 0;
		_390._3087 = Math.min(_8843, _6668);
	}
	static _6646(_2512, _2485)
	{
		let _8843;
		_8843 = _2167._5854(_2512, _2485);
		let _390 = _2512[_2485];
		let _6645;
		_6645 = _390._3086() - _390._3084 - _390._3087;
		_390._3088 = Math.min(_8843, _6645);
		_390._3085 = 0;
	}
	static _8844(_2512, _2485)
	{
		let _390 = _2512[_2485];
		if ((!_390._2970) && (!_390._2971))
			return;
		if (_390._2970 && _390._2971)
		{
			let _8845, _8846;
			_8845 = _2167._5853(_2512, _2485);
			_8846 = _2167._5854(_2512, _2485);
			if (_8845 + _8846 <= _390._3086())
			{
				_390._3084 = 0;
				_390._3087 = _8845;
				_390._3088 = _8846;
				_390._3085 = 0;
			}
			else
			{
				_390._3084 = 0;
				_390._3087 = _8845 * _390._3086() / (_8845 + _8846);
				_390._3088 = _8846 * _390._3086() / (_8845 + _8846);
				_390._3085 = 0;
			}
			return;
		}
		if (_390._2970)
			_1230._6669(_2512, _2485);
		if (_390._2971)
			_1230._6646(_2512, _2485);
	}
	static _2983(_2512)
	{
		for (let _1051 = 0; _1051 < _2512.length; _1051++)
			_1230._8844(_2512, _1051);
	}
	static _3070(_2942, _727)
	{
		let _1650;
		_1650 = -1;
		for (let _1051 = 0; _1051 < _2942.length; _1051++)
		{
			let _3071 = _2942[_1051];
			if (_3071._1534)
				continue;
			if (_3071._1535._1536 || _1230._2472(_2942, _1051) == -1)
			{
				if (_3071._1535._3072)
					_1650 = 0;
				else
					_1650 = -1;
			}
			else
			{
				if (_1650 != -1)
					_1650++;
			}
			if (_727 == _3071)
				return _1650;
		}
		return -1;
	}
	static _8847(_727)
	{
		return _1230._3070(_874, _727);
	}
	static _8848(_2942, _727)
	{
		let _3074;
		_3074 = _1230._3070(_2942, _727);
		if (_3074 == -1)
			return false;
		return true;
	}
	static _3073(_727)
	{
		return _1230._8848(_874, _727);
	}
	static _8849(_2942, _8850)
	{
		let _3143, _3144;
		[_3143, _3144] = _1230._7378(_2942, _8850);
		return _1230._8848(_2942, _2942[_3143]);
	}
	static _8851(_8850)
	{
		return _1230._8849(_874, _8850);
	}


	static _7377(_2942, _727)
	{
		let _8852 = _727._2941(_2942);
		let _1650;
		_1650 = -1;
		for (let _909 = 0; _909 < _2942.length; _909++)
		{
			let _3071;
			_3071 = _2942[_909];
			if (_3071._1534)
				continue;
			if (_3071._1535._1536 || _1230._2472(_2942, _909) == -1)
				_1650++;
			if (_909 >= _8852)
				return _1650;
		}
		return _1650;
	}
	static _8853(_727)
	{
		return _1230._7377(_874, _727);
	}
	static _7378(_2942, _8854)
	{
		let _3143, _3144;
		let _3068;
		_3068 = -1;
		for (let _909 = 0; _909 < _2942.length; _909++)
		{
			let _3071;
			_3071 = _2942[_909];
			if (_3071._1534)
				continue;
			if (_3071._1535._1536 || _1230._2472(_2942, _909) == -1)
			{
				_3068++;
				if (_8854 == _3068)
				{
					_3143 = _909;
				}
				if (_8854 + 1 == _3068)
				{
					return [_3143, _3144];;
				}
			}
			_3144 = _909;
		}
		return [_3143, _3144];
	}
	static _8855(_8854)
	{
		return _1230._7378(_874, _8854);
	}
	static _8856(_2942, _8857)
	{
		let _8850;
		_8850 = _1230._7377(_2942, _8857);
		let _8858, _8859;
		[_8858, _8859] = _1230._7378(_2942, _8850);
		return _2942[_8858];
	}
	static _8860(_8857)
	{
		return _1230._8856(_874, _8857);
	}
	static _8861(_2942)
	{
		let _3068;
		_3068 = 0;
		for (let _909 = 0; _909 < _2942.length; _909++)
		{
			let _3071;
			_3071 = _2942[_909];
			if (_3071._1534)
				continue;
			if (_3071._1535._1536 || _1230._2472(_2942, _909) == -1)
				_3068++;
		}
		return _3068;
	}
	static _8862()
	{
		return _1230._8861(_874);
	}

	static _8863(_335, _8864)
	{
		switch (_8864)
		{
			case F("音高音量"): return _335._8617; break;
			case F("上下行"): return _335._8619; break;
			case F("音节数"): return _335._8621; break;
		}
	}
	static _8865(_335, _8864)
	{
		switch (_8864)
		{
			case F("音高音量"): return _335._8616; break;
			case F("上下行"): return _335._8618; break;
			case F("音节数"): return _335._8620; break;
		}
	}
	static _8866(_335, _8867, _8864)
	{
		switch (_8864)
		{
			case F("音高音量"): _335._8617 = _8867; break;
			case F("上下行"): _335._8619 = _8867; break;
			case F("音节数"): _335._8621 = _8867; break;
		}
	}
	static _8868(_335, _8869, _8864)
	{
		switch (_8864)
		{
			case F("音高音量"): _335._8616 = _8869; break;
			case F("上下行"): _335._8618 = _8869; break;
			case F("音节数"): _335._8620 = _8869; break;
		}
	}
	static _8870(_2471, _727, _8864)
	{
		let _8852 = _727._2941(_2471);
		if (this._8865(_727._1535, _8864) == false)
			console.assert(0);
		let _8871;
		_8871 = _8852;
		if (!this._8863(_2471[_8852]._1535, _8864))
		{
			for (let _5430 = _8852 - 1; _5430 >= 0; _5430--)
			{
				let _8872;
				_8872 = _2471[_5430];
				if (_8872._1534)
					continue;
				let _8873;
				_8873 = _8872._1535;
				if (this._8865(_8873, _8864) == false)
					break;
				_8871 = _5430;
				if (this._8863(_8873, _8864))
					break;
			}
		}
		let _8874;
		_8874 = _8852;
		for (let _5430 = _8852 + 1; _5430 < _2471.length; _5430++)
		{
			let _8872;
			_8872 = _2471[_5430];
			if (_8872._1534)
				continue;
			let _8873;
			_8873 = _8872._1535;
			if (this._8865(_8873, _8864) == false)
				break;
			if (this._8863(_8873, _8864))
				break;
			_8874 = _5430;
		}
		return [_8871, _8874];
	}
	static _8875(_727, _8864)
	{
		return _1230._8870(_874, _727, _8864);
	}



	static _2428(_727)
	{
		if (_727._2134.length == 0)
			return true;
		if (_727._1534)
		{
			if (!_727._947)
				return false;
			if (!_727._953[0])
				return false;
			if (!_727._958)
				return false;
			if (!_727._959)
				return false;
			if (!_727._960)
				return false;
		}
		else
		{
			if (!_727._947)
				return false;
			if (!_727._953[0])
				return false;
			if (!_727._958)
				return false;
			if ( (!_727._961) ||  _1230._1546(_874.indexOf(_727))  )
			{
				if (!_727._959)
					return false;
				if (!_727._960)
					return false;
			}
		}
		return true;
	}
	static _2318(_727)
	{
		if (_727._2134.length == 0)
			return false;
		if (_727._1534)
		{
			if (!_727._947)
				return true;
			if (!_727._953[0])
				return true;
			if (!_727._958)
				return true;
		}
		else
		{
			if (!_727._947)
				return true;
			if (!_727._953[0])
				return true;
			if (!_727._958)
				return true;
		}
		return false;
	}
	static _2356(_727)
	{
		return _1230._8876(_727, _90.value);
	}
	static _8876(_727, _8877)
	{
		let _2363, _2464;
		[_2363, _2464] = _2462(_8877);
		if (_2464 && _2363 == "")
		{
			if (_49.contentWindow._2338(_727._7670()))
				return true;
			else
				return false;
		}
		switch (_2363)
		{
			case "vocal":
				if (_727._947)
					return true;
				if (_727._953[0])
					return true;
				break;
			case "modification":
				if (_727._958)
					return true;
				break;
			case "beat":
				if (_727._959)
					return true;
				if (_727._960)
					return true;
				break;
			case "instrument":
				if (_727._958)
					return true;
				if (_727._959)
					return true;
				if (_727._960)
					return true;
				break;
			case "vocal and beat":
				if (_727._947)
					return true;
				if (_727._953[0])
					return true;
				if (_727._959)
					return true;
				if (_727._960)
					return true;
				break;
			case "vocal and modification":
				if (_727._947)
					return true;
				if (_727._953[0])
					return true;
				if (_727._958)
					return true;
				break;
			case "vocal and instrument":
				if (_727._947)
					return true;
				if (_727._953[0])
					return true;
				if (_727._958)
					return true;
				if (_727._959)
					return true;
				if (_727._960)
					return true;
				break;
		}
		return false;
	}




	static _2816(_727)
	{
		let _2183;
		_2183 = _727._2134;
		let _2937;
		_2937 = 0;
		for (let _1051 = 0; _1051 < _2183.length; _1051++)
		{
			let _741;
			_741 = _2183[_1051];
			if (_741._2143)
				continue;
			let _335;
			_335 = _741._6579;
			if (_335._2973)
				_2937++;
		}
		return _2937;
	}

	static _2162(_727)
	{
		let _2183;
		_2183 = _727._2134;
		if (_2183.length)
		{
			let _8109;
			_8109 = _2183[0];
			_8109._3093 = 0;
			let _8099;
			_8099 = _2183[_2183.length - 1];
			_8099._3094 = 0;
		}
	}

	static _2163(_727)
	{
		let _2183;
		_2183 = _727._2134;
		for (let _1233 = _2183.length - 1; _1233 >= 0; _1233--)
		{
			let _741;
			_741 = _2183[_1233];
			if (!_741._2143)
			{
				let _335;
				_335 = _741._6579;
				_335._2973 = true;
				break;
			}
		}
		for (let _1233 = _2183.length - 1; _1233 >= 0; _1233--)
		{
			let _741;
			_741 = _2183[_1233];
			if (_741._5979())
			{
				for (_1233--; _1233 >= 0; _1233--)
				{
					let _741;
					_741 = _2183[_1233];
					if (!_741._2143)
					{
						let _335;
						_335 = _741._6579;
						_335._2973 = true;
						break;
					}
				}
			}
		}
	}



	static _2472(_2471, _909)
	{
		for (let _5430 = _909 - 1; _5430 >= 0; _5430--)
		{
			let _8872;
			_8872 = _2471[_5430];
			if (!_8872._1534)
				return _5430;
		}
		return -1;
	}
	static _2474(_2471, _909)
	{
		for (let _5430 = _909 + 1; _5430 < _2471.length; _5430++)
		{
			let _8872;
			_8872 = _2471[_5430];
			if (!_8872._1534)
				return _5430;
		}
		return -1;
	}
	static _3194(_2471, _909)
	{
		let _8878;
		_8878 = 0;
		for (let _6436 = 0; _6436 < _2471.length; _6436++)
		{
			if (_6436 == _909)
				return _8878;
			let _727;
			_727 = _2471[_6436];
			if (!_727._1534)
				_8878++;
		}
		return -1;
	}
	static _2787(_2471, _727)
	{
		let _909;
		_909 = _727._2941(_2471);
		if (_1230._2472(_2471, _909) == -1)
			return true;
		return false;
	}
	static _8879(_2471, _727)
	{
		let _909;
		_909 = _727._2941(_2471);
		if (_1230._2474(_2471, _909) == -1)
			return true;
		return false;
	}
	static _2788(_2471)
	{
		let _8880;
		_8880 = 0;
		for (let _1480 = 0; _1480 < _2471.length; _1480++)
		{
			let _727;
			_727 = _2471[_1480];
			if (_727._1534)
				continue;
			_8880++;
		}
		return _8880;
	}


	static _8548(_727)
	{
		let _1240;
		_1240 = _1230._1241(_727)
		let _8881 = new Array(_949._950);
		for (let _948 = 0; _948 < _949._950; _948++)
		{
			let _8882;
			_8882 = _8881[_948] = new Array(_1240);
			_8882.fill(0);
		}
		let _1303, _1867;
		_1303 = _727._1559;
		_1867 = _1195._1870;
		function _8883(_8884)
		{
			return _1867 * _8884 * 60 / _1303;
		}
		let _3051 = _727._3002;
		for (let _3052 = 0; _3052 < _3051.length; _3052++)
		{
			let _576;
			_576 = _3051[_3052];
			let _3859;
			_3859 = _576._3010;
			let _8885 = "timbre_switch_";
			if (!_870._1684(_3859, _8885))
				continue;
			let _948;
			_948 = _870._1788(_3859, _3859.length - _8885.length);
			_948 = Number(_948);
			let _3187;
			_3187 = _8881[_948];
			let _8886, _8887;
			_8886 = _8883(_576._2679);
			_8887 = _8883(_576._2680);
			let _8888, _8889;
			_8888 = Math.max(0, Math.round(_8886));
			_8889 = Math.min(_3187.length - 1, Math.round(_8887));
			for (let _6436 = _8888; _6436 <= _8889; _6436++)
			{
				let _8884;
				_8884 = _870._1058(_576._2679, _576._2680, _8886, _8887, _6436);
				_3187[_6436] = _576._2520(_8884);
			}
		}
		let _8890 = _8881[0];
		for (let _8370 = 0; _8370 < _1240; _8370++)
		{
			let _8891;
			_8891 = 0;
			for (let _948 = 1; _948 < _949._950; _948++)
				_8891 += _8881[_948][_8370];
			if (_8891 > 1)
			{
				for (let _948 = 1; _948 < _949._950; _948++)
					_8881[_948][_8370] /= _8891;
				_8891 = 1;
			}
			let _8892;
			_8892 = 1 - _8891;
			_8890[_8370] = _8892;
		}
		return _8881;
	}
	static _8893(_727)
	{
		let _8894 = new Array(_949._950);
		{
			let _8895 = _727._961 ? _727._1567 : 0;
			let _8896;
			_8896 = _1195._8488(_727._1244[0], _727._953[0], _8895);
			if (_8896 == null)
				return null;
			_8894[0] = _8896;
			for (let _948 = 1; _948 < _949._950; _948++)
			{
				let _951;
				_951 = _1195._8488(_727._1244[_948], _727._953[_948], _8895);
				_8894[_948] = _951;
			}
		}

		let _8881;
		_8881 = _1230._8548(_727);

		let _8897;
		_8897 = new Float64Array(_8894[0].length);
		for (let _858 = 0; _858 < _8897.length; _858++)
		{
			let _2761;
			_2761 = 0;
			for (let _948 = 0; _948 < _949._950; _948++)
			{
				let _951;
				{
					let _945 = _8894[_948];
					if (_945 && _858 < _945.length)
						_951 = _945[_858];
					else
						continue;
				}
				let _3157;
				{
					let _8898;
					if (_727._1534)
						_8898 = _727._1552[_948];
					else
						_8898 = _727._1553[_948];
					if (_8898)
					{
						let _8899 = _8881[_948];
						if (_858 < _8899.length)
							_3157 = _8899[_858];
						else if (_8899.length > 0)
							_3157 = _8899[_8899.length - 1];
						else
							continue;
					}
					else
						continue;
				}
				_2761 += _951 * _3157;
			}
			_8897[_858] = _2761;
		}
		return _8897;
	}

	static _7184(_727)
	{
		let _8565 = new Array();
		_8565.length = _727._953[0].length;
		_8565.fill(1);
		let _8541;
		_8541 = _2208._2234(_727._1559) * _1195._1870;
		let _8570;
		_8570 = _727._3002;
		for (let _8571 = 0; _8571 < _8570.length; _8571++)
		{
			let _8572 = _8570[_8571];
			let _1793, _7161;
			_1793 = Math.round(_8572._2679 * _8541);
			_7161 = Math.round(_8572._2680 * _8541);
			let _7162, _7163;
			_7162 = _1793;
			if (_7162 < 0)
				_7162 = 0;
			_7163 = _7161;
			if (_7163 >= _8565.length)
				_7163 = _8565.length - 1;
			for (let _7164 = _7162; _7164 <= _7163; _7164++)
			{
				let _7165;
				_7165 = _7164 - _1793;
				_7165 /= _8541;
				let value;
				value = _8572._2520(_8572._2679 + _7165);
				if (_8572._3010 == "amplitude")
				{
					if (_8572._3013)
						_8565[_7164] *= (1 + value);
					else
						_8565[_7164] *= (1 - value);
				}
			}
		}
		return _8565;
	}

	static _8900(_723, _7591, _7586, _7481)
	{
		function _8901(_8902, _8903) 
		{
			let _8904;
			_8904 = _1356._1373(_8903);
			let _7087 = _8902.length;
			for (let _7091 = 0; _7091 < _7087; _7091++)
			{
				_8902[_7091][0] = _8904[_7091][0];
				_8902[_7091][1] = _8904[_7091][1];
			}
		}
		function _8905(_8903, _8902)
		{
			let _8906;
			_8906 = _1356._1375(_8902);
			let _7086 = _8903.length;
			for (let x = 0; x < _7086; x++)
				_8903[x] = _8906[x];
		}

		const _8465 = 256;
		if ((_8465 % 2) != 0)
			console.assert(0);
		const _8466 = _8465 / 2;
		const _8907 = Math.floor(_8465 / 2) + 1;

		let _601 = new Array(_8907);
		_601.fill(0);
		let _8908, _8909;
		_8908 = Math.round(_870._1058(0, _8907 - 1, 0, _1195._1870 / 2, _7591));
		_8909 = Math.round(_870._1058(0, _8907 - 1, 0, _1195._1870 / 2, _7586 == -1 ? _1195._1870 / 2 : _7586));
		if (_8908 < 0)
			_8908 = 0;
		if (_8908 >= _8907)
			_8908 = _8907 - 1;
		if (_8909 < 0)
			_8909 = 0;
		if (_8909 >= _8907)
			_8909 = _8907 - 1;
		for (let _8910 = _8908; _8910 <= _8909; _8910++)
		{
			let _806;
			_806 = _870._1058(0, _1195._1870 / 2, 0, _8907 - 1, _8910);
			_601[_8910] = _3339._7479(_7591, _7586, _806, _7481);
		}

		let _957 = _723.slice();
		_723.fill(0);
		let _3189;
		_3189 = Math.floor((_723.length + _8466 - 1) / _8466);
		_3189++;
		let _8911 = new Array(_8465);
		let _8902 = new Array(_8907);
		for (let _1051 = 0; _1051 < _8907; _1051++)
			_8902[_1051] = new Array(2);
		function _8912(_1051)
		{
			if (_1051 < 0 || _1051 >= _957.length)
				return 0;
			else
				return _957[_1051];
		}
		function _8913(_1051, _1667)
		{
			if (_1051 < 0 || _1051 >= _723.length)
				return;
			_723[_1051] += _1667;
		}
		for (let _1480 = 0; _1480 < _3189; _1480++)
		{
			let _8914;
			_8914 = _1480 * _8466;
			let _8886, _8887;
			_8886 = _8914 - _8466;
			_8887 = _8914 + _8466 - 1;
			for (let _1873 = 0; _1873 < _8466; _1873++)
				_8911[_1873] = _8912(_8886 + _1873) * _1873 / _8466;
			for (let _1873 = _8466; _1873 < _8465; _1873++)
				_8911[_1873] = _8912(_8886 + _1873) * ((_8465 - _1873) / _8466);
			_8901(_8902, _8911);
			for (let _1051 = 0; _1051 < _8907; _1051++)
			{
				let _8915 = _8902[_1051];
				let _8916 = _601[_1051];
				_8915[0] *= _8916;
				_8915[1] *= _8916;
			}
			_8905(_8911, _8902);
			for (let _1874 = 0; _1874 < _8465; _1874++)
				_8913(_8886 + _1874, _8911[_1874]);
		}
	}
	static _7186(_8917, _8918, _8572, _727, _8919 = false)
	{
		let _8920;
		if (_8919)
			_8920 = _8917.length;
		let _8541;
		_8541 = _2208._2234(_727._1559) * _1195._1870;
		let _1793, _7161;
		_1793 = Math.round(_8572._2679 * _8541);
		_7161 = Math.round(_8572._2680 * _8541);
		let _7218;
		_7218 = _7161 - _1793 + 1;
		if (_7218 <= 0)
			return;
		let _7219;
		_7219 = Math.round(_8572._2583 * _8541);
		let _8921 = new Array();
		_8921.length = _7218;
		for (let _8922 = 0; _8922 < _7218; _8922++)
		{
			let _8923;
			_8923 = _1793 + _8922;
			if (_8923 < 0)
				_8921[_8922] = 0;
			else if (_8923 >= _8918.length)
				_8921[_8922] = 0;
			else
				_8921[_8922] = _8918[_8923] * _8572._2520(_8923 / _8541);
		}
		if (!(_8572._7476 == 0 && _8572._7477 == -1 && _8572._7478 == 0))
			_1230._8900(_8921, _8572._7476, _8572._7477, _8572._7478);
		let _7220;
		_7220 = Math.round(_8572._2584 / _8572._2583);
		let _8924;
		_8924 = _1793;
		for (let _926 = 0; _926 < _7220; _926++)
		{
			let _8925;
			_8925 = 1 - (_926 + 1) / (_7220 + 1);
			
			_8924 += _7219;
			if (!_8919)
				if (_8924 >= _8917.length)
					break;
			for (let _8922 = 0; _8922 < _7218; _8922++)
			{
				let _8923;
				_8923 = _8924 + _8922;
				if (_8923 < 0)
					continue;
				if (_8923 >= _8917.length)
				{
					if (_8919)
					{
						if (_8917[_8923] === undefined)
							_8917[_8923] = 0;
					}
					else
						break;
				}
				_8917[_8923] += _8921[_8922] * _8925;
			}
		}
		if (_8919)
			for (let _1051 = _8920; _1051 < _8917.length; _1051++)
				if (_8917[_1051] === undefined)
					_8917[_1051] = 0;
	}
	static _7187(_1087, _8572, _727)
	{
		let _8926, _7502;
		_8926 = _8572._7485;
		_7502 = _8572._7487;
		
		
		let _8927;
		_8927 = _7502;
		let _8928;
		_8928 = 1 - _8927;
		let _8929;
		_8929 = _8928 * Math.PI / 2;
		let _8930, _8931;
		_8930 = _8927;
		_8931 = _8930 + _8929;
		
		let _8932;
		_8932 = new _3339();
		_870._1768(_8932, _8572);
		_8932._2752 = 1;
		let _8541;
		_8541 = _2208._2234(_727._1559) * _1195._1870;
		let _1793, _7161;
		_1793 = Math.round(_8572._2679 * _8541);
		if (_1793 < 0)
			_1793 = 0;
		_7161 = Math.round(_8572._2680 * _8541);
		if (_7161 >= _1087.length)
			_7161 = _1087.length - 1;
		for (let _858 = _1793; _858 <= _7161; _858++)
		{
			let _8933;
			_8933 = _858 / _8541;
			let _8934;
			_8934 = 1 - _8572._2520(_8933);
			_8934 *= 2;
			let _6005;
			_6005 = _870._1058(1, _8926, 0, 1, _8932._2520(_8933));
			let _8935;
			_8935 = _1087[_858];
			_8935 *= _6005;
			let _8936;
			_8936 = false;
			if (_8935 < 0)
			{
				_8935 = -_8935;
				_8936 = true;
			}

			

			if (_8934 < 1e-5)
			{
				if (_8935 > _8934)
					_8935 = _8934;
			}
			else
			{
				_8935 /= _8934;
				
				
				if (_8935 <= _8930)
				{

				}
				else if (_8935 >= _8931)
				{
					_8935 = 1;
				}
				else
				{
					_8935 = _8927 + _8928 * Math.sin((Math.PI / 2) * (_8935 - _8927) / _8929);
				}
				
				_8935 *= _8934;
			}

			if (_8936)
				_8935 = -_8935;
			_1087[_858] = _8935;
		}
	}
	static _8704(_727)
	{
		if (!_727._953[0])
			return [null, null, null, null, null];

		let _6287, _6288, _610, _8937, _8938;
		_6287 = _1195._8488(_727._1243, _727._947, _727._961 ? _727._1567 : 0);
		_6288 = _1230._8893(_727);
		_610 = _1195._8488(_727._1247, _727._958, _727._1572);
		_8937 = _1195._8488(_727._7443, _727._959, _727._1573);
		_8938 = _1195._8488(_727._7444, _727._960, _727._1574);

		
		let _8565;
		_8565 = _1230._7184(_727)
		for (let _858 = 0; _858 < _8565.length; _858++)
		{
			let _8939;
			_8939 = _8565[_858];
			if (_6287 && _858 < _6287.length)
				_6287[_858] *= _8939;
			if (_6288 && _858 < _6288.length)
				_6288[_858] *= _8939;
			if (_8937 && _858 < _8937.length)
				_8937[_858] *= _8939;
			if (_8938 && _858 < _8938.length)
				_8938[_858] *= _8939;
		}

		
		if (_727._1534 && _6288)
		{
			let _8570;
			_8570 = _727._3002;
			for (let _8571 = 0; _8571 < _8570.length; _8571++)
			{
				let _8572 = _8570[_8571];
				if (_8572._3010 == "overdrive")
					_1230._7187(_6288, _8572, _727);
			}
		}

		
		{
			let _8940, _8941;
			if (_6287)
				_8940 = new Float64Array(_6287);
			if (_6288)
				_8941 = new Float64Array(_6288);
			let _8570;
			_8570 = _727._3002;
			for (let _8571 = 0; _8571 < _8570.length; _8571++)
			{
				let _8572 = _8570[_8571];
				if (_8572._3010 != "echo")
					continue;
				if (_6287)
					_1230._7186(_6287, _8940, _8572, _727);
				if (_6288)
					_1230._7186(_6288, _8941, _8572, _727);
			}
		}

		return [_6287, _6288, _610, _8937, _8938];
	}

	static _3045(_727)
	{
		let _2512;
		_2512 = _1538._2510(_727);
		for (let _8942 = 0; _8942 < _2512.length; _8942++)
		{
			let _390;
			_390 = _2512[_8942];
			_390._2586._6197(_2512, _8942, "_1794");
			_390._2586._6197(_2512, _8942, "_1795");
		}
		_1538._2553(_727, _2512);
	}

	static _2360(_727, _2358 = true, _2359 = true)
	{
		let _909;
		_909 = _874.indexOf(_727);
		if (_2359)
			_911._912(_909);
		if (_2358)
			_727._2260();
		_727._2343 = new Date().getTime();
		_920._919(_909);
		if (_2358)
			_917._919(_909);
		_884._886();
	}



	static _8943(_909)
	{
		return this._8944(_874, _909);
	}
	static _8944(_2942, _909)
	{
		let _1650;
		_1650 = 0;
		for (let _2420 = _909; _2420 > 0; _2420--)
		{
			let _727;
			_727 = _2942[_2420];
			if (!_727._961)
				break;
			_1650++;
		}
		return _1650;
	}
	static _7426(_8945)
	{
		let _7425;
		_7425 = -1;
		for (let _2420 = 0; _2420 < _874.length; _2420++)
		{
			let _727;
			_727 = _874[_2420];
			if (!_727._961)
				_7425 = _2420;
			if (_8945 == _2420)
				return _7425;
		}
		return -1;
	}
	static _8946(_2942, _8947)
	{
		for (let _2420 = _8947 - 1; _2420 >= 0; _2420--)
		{
			let _727;
			_727 = _2942[_2420];
			if (!_727._961)
				return _2420;
		}
		return -1;
	}
	static _7982(_8947)
	{
		return this._8946(_874, _8947);
	}
	static _7321(_2942, _8947)
	{
		for (let _2420 = _8947 + 1; _2420 < _2942.length; _2420++)
		{
			let _727;
			_727 = _2942[_2420];
			if (!_727._961)
				return _2420;
		}
		return -1;
	}
	static _8948(_8947)
	{
		return this._7321(_874, _8947);
	}
	static _1524(_1523)
	{
		switch (_1523)
		{
			case 0: return [128, 0, 128];
			case 1: return [50, 143, 0];
			case 2: return [1, 83, 229];
			case 3: return [251, 129, 129];
			case 4: return [199, 154, 7];
		}
	}
	static _1540(_909)
	{
		let _1523;
		_1523 = _1230._8943(_909);

		if (_1523 == 0)
			return "inherit";
		let _1650;
		_1650 = _1230._1524(_1523);
		return "rgb(" + _1650.join(",") + ")";
	}
	static _1546(_909)
	{
		if (_909 - 1 < 0)
			return true;
		let _8949;
		_8949 = _1230._8943(_909 - 1);
		if (_8949 == 0)
			return false;

		if (_8949 >= _249.length - 1)
			return true;

		
		
		
		
		
		
		
		
		let _8950;
		_8950 = _8949 + 1;
		for (let _2420 = _909 + 1; _2420 < _874.length; _2420++)
			if (_874[_2420]._961)
				_8950++;
			else
				break;
		if (_8950 >= _249.length)
			return true;

		return false;
	}







	static _2511(_1154)
	{
		let _2405;
		_2405 = new Array();
		let _2509;
		_2509 = _1538._2510(_1154);
		_2405.length = _2509.length;
		for (let _2485 = 0; _2485 < _2509.length; _2485++)
		{
			let _2552 = _2509[_2485];
			let _8951;
			_8951 = _2552._2527;
			_2405[_2485] = _8951._2558;
		}
		_2404(_2405);
		return _2405;
	}
	static _2513(_1154)
	{
		let _8952;
		_8952 = new Array();
		let _2509;
		_2509 = _1538._2510(_1154);
		_8952.length = _2509.length;
		for (let _1051 = 0; _1051 < _2509.length; _1051++)
		{
			let _2552 = _2509[_1051];
			let _415 = _2552._2586;
			_8952[_1051] = _415._2150;
		}
		return _8952;
	}
	static _8953(_323, _8954, _894)
	{
		if (_8954 == -1)
			return true;
		let _8955, _3071;
		_8955 = _323[_8954];
		_3071 = _323[_894];
		switch (_3071._1555)
		{
			case F("自动"): break;
			case F("重新开始"): return true;
			case F("继续上一行"): return false;
		}
		if (_3071._1535._1536)
			return true;
		if (_8955._1554 != _3071._1554)
			return true;
		if (_8955._1534 != _3071._1534)
			return true;
		return false;
	}
	static _7316(_323, _909)
	{
		return _1230._8953(_323, _1230._8946(_323, _909), _909);
	}
	static _7315(_909)
	{
		return this._7316(_874, _909);
	}
	static _7318(_323, _909)
	{
		let _7320;
		_7320 = _1230._7321(_323, _909);
		let _7317;
		if (_7320 == -1)
			_7317 = true;
		else
			_7317 = _1230._8953(_323, _909, _7320);
		return _7317;
	}
	static _7317(_909)
	{
		return this._7318(_874, _909);
	}
}
function _3046(_727, _2358 = true)
{
	_1230._2360(_727, _2358);
}




_870._1749 = function () { return false; };
function __makeSeg(seg) {
  if (!seg) return null;
  return {
    '开始音标': seg._2291,
    '开始音标_非音节性的影响者': seg._2292,
    '开始音标_非音节性被影响的程度': seg._3584,
    '𝓅清擦音最前面时域爆破': seg._3585,
    '开始辅音音标': seg._2293,
    '结束音标': seg._2294,
    '结束音标_非音节性的影响者': seg._2295,
    '结束音标_非音节性被影响的程度': seg._3586,
    '持续时间': seg._3587,
    '开始控制点时间': seg._3588,
    '开始控制点频率': seg._3589,
    '结束控制点时间': seg._3590,
    '结束控制点频率': seg._3591,
    '类型': seg._3592,
    '继续': seg._3593 === true,
    '待续': seg._3594 === true,
    '结束音符是爆破音不参与参数渐变': seg._3595 === true,
    '开始音符是爆破音不参与参数渐变': seg._3596 === true,
    '清擦音实际长度': seg._3597,
    '用于过度时使能': seg._2288 === true,
    '用于过度时本音节的时间': seg._3598,
    '浊辅音前声带音实际长度': seg._3599,
    '音量包络': seg._3604 ? {
      '开始位置x': seg._3604._6451,
      '开始位置y': seg._3604._3614,
      '开始方向相对x': seg._3604._6452,
      '开始方向相对y': seg._3604._6453,
      '中间位置x': seg._3604._6126,
      '中间位置y': seg._3604._6233,
      '中间左方向相对x': seg._3604._6454,
      '中间左方向相对y': seg._3604._6455,
      '中间右方向相对x': seg._3604._6230,
      '中间右方向相对y': seg._3604._6231,
      '结束位置x': seg._3604._6456,
      '结束位置y': seg._3604._6232,
      '结束方向相对x': seg._3604._6227,
      '结束方向相对y': seg._3604._6228,
    } : null,
  };
}
function __detailFromOld(det) {
  return {
    '左附属发音小段数组': det._2283.map(__makeSeg),
    '核心发音小段数组': det._2284.map(__makeSeg),
    '右附属发音小段数组': det._2285.map(__makeSeg),
    '后面的音节过度发音小段': __makeSeg(det._2287),
  };
}
function __makeSyllable(src, language) {
  const s = new _3513();
  const native = src['原生表音法的音节'] || '';
  if ((language === 'chinese' || language === 'cantonese') && native && !src['休止符']) {
    const pinyin = native.replace(/[0-9]/g, '').replaceAll('v', 'ü');
    if (pinyin && pinyin !== 'null') {
      if (!_2060._2061) _2060._1385();
      _2060._864(s, pinyin);
    }
  }
  s._2126 = src['休止符'] === true;
  s._3571 = src['后面连音数量'] || 0;
  s._2173 = src['左附属辅音'] || '';
  s._2174 = src['左核心辅音'] || '';
  s._2175 = src['核心元音'] || '';
  s._2176 = src['右核心辅音'] || '';
  s._2177 = src['右附属辅音'] || '';
  s._2127 = native;
  s._2150 = src['音符显示'] || '';
  s._2149 = src['辅助显示'] || '';
  s._2147 = src['原文'] || '';
  s._2146 = src['分身'] || 0;
  s._2153 = src['原文重复序号'] || 1;
  s._2152 = src['句子中的位置'] || 0;
  s._2148 = src['词的结束'] === true;
  s._3849 = src['右附属辅音可以借出'] === true;
  s._3850 = src['右附属辅音已经借出'] === true;
  s._3856 = src['右附属辅音可以去掉'] === true;
  s._3851 = src['右附属辅音已经去掉'] === true;
  s._3853 = src['核心左辅音可以借入'] === true;
  s._3854 = src['核心左辅音是借入的'] === true;
  s._3855 = src['核心左辅音可以借入的字符'] || '';
  s._3857 = src['左附属辅音可以去掉'] === true;
  s._3858 = src['左附属辅音已经去掉'] === true;
  if (language === 'english' && !src['休止符']) {
    const nucleus = src['核心元音'] || '';
    if (nucleus === 'eɪ') {
      s._3537._3656 = _3543._3658;
      s._3537._3698 = 1;
      s._3537._3699 = 0;
      s._3537._3700 = 0.3;
    } else if (['ɔɪ', 'əʊ', 'aɪ', 'aʊ', 'ɪə', 'ʊə', 'ɛə'].includes(nucleus)) {
      s._3537._3656 = _3543._3657;
      s._3537._3698 = 1;
      s._3537._3699 = 0;
      s._3537._3700 = 0.3;
    }
  }
  return s;
}
function __generate(rowNotes, language) {
  const notes = rowNotes.map((n) => {
    const note = new _2139();
    note._2140 = n['音高'];
    note._2141 = n['时长'];
    note._3093 = n['左侧过度时长'];
    note._3094 = n['右侧过度时长'];
    note._8694 = n['左侧吐字自动'] !== false;
    note._7898 = n['左侧吐字延迟开始'] || 0;
    note._7899 = n['左侧吐字建立耗时'];
    note._8695 = n['右侧吐字自动'] !== false;
    note._7900 = n['右侧吐字消失耗时'];
    note._7901 = n['右侧吐字提前结束'] || 0;
    note._8716 = n['左侧频率沿着吐字降低率'] || 0;
    note._8717 = n['右侧频率沿着吐字降低率'] || 0;
    note._8718 = n['左侧频率沿着吐字降低时长'];
    note._8719 = n['右侧频率沿着吐字降低时长'];
    note._2143 = n['连音'] === true;
    note._2125 = __makeSyllable(n['音节发音'] || {}, language);
    note._8031 = n['注释'] || '';
    const auto = n['自动谱曲'];
    if (auto) {
      note._6579._2973 = auto['节拍结束'] === true;
      note._6579._3432 = auto['节拍方式'] || '';
      note._6579._2558 = auto['音节在眼睛曲线的的时间点'] || 0;
      note._6579._2528 = auto['句子中间特色'] || '';
      note._6579._3355 = auto['眼睛之间停顿'] === true;
    }
    return note;
  });
  const fakeRow = { _2134: notes, _1534: false, _1557: language || 'chinese' };
  const groups = _1538._2510(fakeRow);
  for (let i = 0; i < groups.length; i++) groups[i]._2586._6142(groups, i);
  _1538._2553(fakeRow, groups);
  return fakeRow._2134.map((note) => ({
    detail: __detailFromOld(note._2125._2280),
    syllable: note._2125,
  }));
}
function __attachToRow(row) {
  const notes = row && row['音符'];
  if (!Array.isArray(notes) || notes.length === 0) return;
  const language = row['语种'] || 'chinese';
  
  const hasMissingPhonemes = notes.some((n) => {
    if (!n || n['连音'] === true) return false;
    const syl = n['音节发音'] || {};
    if (syl['休止符'] === true) return false;
    return !['左附属辅音', '左核心辅音', '核心元音', '右核心辅音', '右附属辅音'].some(
      (k) => (syl[k] || '') !== '',
    );
  });
  if (hasMissingPhonemes) return;
  const results = __generate(notes, language);
  const flags = [
    ['_3849', '右附属辅音可以借出'],
    ['_3850', '右附属辅音已经借出'],
    ['_3856', '右附属辅音可以去掉'],
    ['_3851', '右附属辅音已经去掉'],
    ['_3853', '核心左辅音可以借入'],
    ['_3854', '核心左辅音是借入的'],
    ['_3855', '核心左辅音可以借入的字符'],
    ['_3857', '左附属辅音可以去掉'],
    ['_3858', '左附属辅音已经去掉'],
  ];
  for (let i = 0; i < notes.length && i < results.length; i++) {
    const syl = notes[i] && notes[i]['音节发音'];
    if (!syl) continue;
    const oldSyl = results[i].syllable;
    syl['发音详细参数'] = results[i].detail;
    for (const [oldKey, newKey] of flags) {
      if (newKey === '核心左辅音可以借入的字符') syl[newKey] = oldSyl[oldKey] || '';
      else syl[newKey] = oldSyl[oldKey] === true;
    }
  }
}
global.LegacyPronunciation = {
  displaySymbol: key => _2167._5866(key)?._1665 || key,
  generate: __generate,
  attachToRow: __attachToRow,
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
